from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, FileResponse
import asyncio
import json
import os
import glob

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

pipeline_state = {
    "status": "idle",
    "current_step": 0,
    "steps": [
        {"id": 1, "name": "Sequence prep", "status": "idle"},
        {"id": 2, "name": "AlphaFold2", "status": "idle"},
        {"id": 3, "name": "ESMFold", "status": "idle"},
        {"id": 4, "name": "Boltz-2", "status": "idle"},
        {"id": 5, "name": "Docking", "status": "idle"},
    ],
    "logs": [],
    "demo": True,
}
DEMO_RESULTS = {
    "alphafold": {"mean_plddt": 0, "ptm": 0, "status": "skipped"},
    "nanofold": {
        "alpha7_nacr_ecd": {"mean_plddt": 31.16, "time_sec": 5.4, "status": "low_confidence"},
        "amyloid_beta42": {"mean_plddt": 38.96, "time_sec": 0.9, "status": "low_confidence"}
    },
    "boltz2": {"iptm": 0.401, "ptm": 0.36, "composite": 0.393, "status": "low_confidence"},
    "docking": {
        "best_affinity_kcal_mol": -7.93,
        "molecule": "tropisetron",
        "receptor": "3SQ6 crystal structure",
        "mw": 284.4, "logp": 2.81, "hbd": 1, "hba": 3, "tpsa": 45.3,
        "lipinski_violations": 0,
        "lipinski_status": "pass",
        "docking_status": "pass",
        "interpretation": "Good lead - binds stronger than endogenous acetylcholine at orthosteric site"
    }
}

DEMO_LOGS = [
    ("info",    "step:1"),
    ("info",    "Writing alpha7_nacr_ecd.fasta (237 residues)..."),
    ("info",    "Writing amyloid_beta42.fasta (42 residues)..."),
    ("success", "Sequence prep complete"),
    ("info",    "step:2"),
    ("info",    "Loading ESMFold model on GPU..."),
    ("info",    "Folding alpha7_nacr_ecd (238 residues)..."),
    ("success", "alpha7 nAChR pLDDT: 31.16 (5.4s)"),
    ("info",    "Folding amyloid_beta42 (42 residues)..."),
    ("success", "amyloid_beta42 pLDDT: 38.96 (0.9s)"),
    ("success", "ESMFold complete"),
    ("info",    "step:3"),
    ("info",    "Writing Boltz-2 YAML input..."),
    ("info",    "Running 200 diffusion steps x 5 samples..."),
    ("success", "Best ipTM: 0.401"),
    ("success", "Composite score: 0.393"),
    ("success", "Boltz-2 complete"),
    ("info",    "step:4"),
    ("info",    "Preparing Tropisetron 3D conformer..."),
    ("info",    "MW: 284.4  LogP: 2.81  Lipinski: PASS"),
    ("info",    "Using 3SQ6 crystal structure as receptor"),
    ("info",    "Running AutoDock Vina (exhaustiveness=16)..."),
    ("success", "Best affinity: -7.93 kcal/mol"),
    ("success", "Docking complete"),
    ("success", "PIPELINE_COMPLETE"),
]
@app.get("/api/pipeline/status")
def get_status():
    return {
        "status": pipeline_state["status"],
        "current_step": pipeline_state["current_step"],
        "steps": pipeline_state["steps"],
    }

@app.post("/api/pipeline/run")
async def run_pipeline(body: dict = {}):
    demo = body.get("demo", True)
    pipeline_state["status"] = "running"
    pipeline_state["logs"] = []
    pipeline_state["current_step"] = 0
    for s in pipeline_state["steps"]:
        s["status"] = "idle"
    pipeline_state["demo"] = demo
    return {"started": True, "demo": demo}

@app.post("/api/pipeline/stop")
def stop_pipeline():
    pipeline_state["status"] = "idle"
    pipeline_state["current_step"] = 0
    for s in pipeline_state["steps"]:
        s["status"] = "idle"
    pipeline_state["logs"] = []
    return {"stopped": True}

@app.get("/api/results")
def get_results():
    def load(path):
        try:
            with open(path) as f:
                return json.load(f)
        except:
            return {}
    if pipeline_state.get("demo"):
        return DEMO_RESULTS
    return {
        "alphafold": load("results/alphafold/summary.json"),
        "nanofold":  load("results/nanofold/summary.json"),
        "boltz2":    load("results/boltz2/summary.json"),
        "docking":   load("results/docking/summary.json"),
    }

@app.get("/api/results/download/{filename}")
def download_file(filename: str):
    for folder in ["results/alphafold", "results/nanofold", "results/boltz2", "results/docking"]:
        path = os.path.join("/root/alpha7_app", folder, filename)
        if os.path.exists(path):
            return FileResponse(path)
    return {"error": "File not found"}
@app.get("/api/pipeline/stream")
async def stream_pipeline():
    async def event_generator():
        if pipeline_state["status"] != "running":
            yield "data: {\"type\": \"error\", \"message\": \"Pipeline not started\"}\n\n"
            return

        demo = pipeline_state.get("demo", True)

        if demo:
            step_map = {1: 0, 2: 1, 3: 2, 4: 3, 5: 4}
            for log_type, message in DEMO_LOGS:
                if message.startswith("step:"):
                    step_num = int(message.split(":")[1])
                    idx = step_map[step_num]
                    if idx > 0:
                        pipeline_state["steps"][idx - 1]["status"] = "done"
                    pipeline_state["steps"][idx]["status"] = "running"
                    pipeline_state["current_step"] = step_num
                    await asyncio.sleep(0.8)
                    continue
                entry = {"type": log_type, "message": message}
                pipeline_state["logs"].append(entry)
                yield f"data: {json.dumps(entry)}\n\n"
                await asyncio.sleep(0.5)
            for s in pipeline_state["steps"]:
                s["status"] = "done"
            pipeline_state["status"] = "complete"
            yield "data: {\"type\": \"success\", \"message\": \"PIPELINE_COMPLETE\"}\n\n"
        else:
            scripts = [
                ("data/prepare_sequences.py", 1),
                ("pipeline/03_nanofold_predict.py", 2),
                ("pipeline/02_boltz2_complex.py", 3),
                ("pipeline/04_docking_analysis.py", 4),
            ]
            for script, step_num in scripts:
                idx = step_num - 1
                pipeline_state["steps"][idx]["status"] = "running"
                pipeline_state["current_step"] = step_num
                proc = await asyncio.create_subprocess_exec(
                    "/root/nanoFold-Competition/.venv/bin/python3" if "03_nanofold" in script else "python", script,
                    stdout=asyncio.subprocess.PIPE,
                    stderr=asyncio.subprocess.STDOUT,
                    cwd="/root/alpha7_app"
                )
                async for line in proc.stdout:
                    msg = line.decode().strip()
                    if msg:
                        log_type = "success" if msg.startswith(("done", "complete", "pass")) else "info"
                        entry = {"type": log_type, "message": msg}
                        pipeline_state["logs"].append(entry)
                        yield f"data: {json.dumps(entry)}\n\n"
                await proc.wait()
                pipeline_state["steps"][idx]["status"] = "done" if proc.returncode == 0 else "error"
            pipeline_state["status"] = "complete"
            yield "data: {\"type\": \"success\", \"message\": \"PIPELINE_COMPLETE\"}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")
