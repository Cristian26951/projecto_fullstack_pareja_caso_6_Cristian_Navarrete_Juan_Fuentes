from typing import List, Optional
from bson import ObjectId
from bson.errors import InvalidId
from fastapi import FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from pymongo import ReturnDocument

try:
    from .database import ordenes_servicio_collection, repuestos_usados_collection
    from .models import (
        OrdenTallerCreate, OrdenTallerResponse, OrdenTallerUpdate,
        RepuestoUsadoCreate, RepuestoUsadoResponse,
    )
except ImportError:
    from database import ordenes_servicio_collection, repuestos_usados_collection
    from models import (
        OrdenTallerCreate, OrdenTallerResponse, OrdenTallerUpdate,
        RepuestoUsadoCreate, RepuestoUsadoResponse,
    )

app = FastAPI(
    title="MotorTech - API Taller Automotriz",
    description="API RESTful asíncrona con FastAPI, Motor y MongoDB",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _parse_object_id(orden_id: str) -> ObjectId:
    try:
        return ObjectId(orden_id)
    except InvalidId:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="ID de orden no válido",
        )


def _serializar_doc(doc: dict) -> dict:
    if doc:
        if "_id" in doc:
            doc["_id"] = str(doc["_id"])
        if "orden_id" in doc and isinstance(doc["orden_id"], ObjectId):
            doc["orden_id"] = str(doc["orden_id"])
    return doc


@app.get("/")
async def inicio():
    return {"message": "API MotorTech funcionando"}


@app.get("/ordenes_servicio", response_model=List[OrdenTallerResponse])
async def listar_ordenes(reparado: Optional[bool] = Query(default=None)):
    filtro = {} if reparado is None else {"reparado": reparado}
    ordenes = await ordenes_servicio_collection.find(filtro).to_list(length=1000)
    return [_serializar_doc(o) for o in ordenes]


@app.post(
    "/ordenes_servicio",
    response_model=OrdenTallerResponse,
    status_code=status.HTTP_201_CREATED,
)
async def crear_orden(orden: OrdenTallerCreate):
    resultado = await ordenes_servicio_collection.insert_one(orden.model_dump())
    nueva = await ordenes_servicio_collection.find_one({"_id": resultado.inserted_id})
    return _serializar_doc(nueva)


@app.put("/ordenes_servicio/{orden_id}", response_model=OrdenTallerResponse)
async def actualizar_orden(orden_id: str, datos: OrdenTallerUpdate):
    oid = _parse_object_id(orden_id)
    actualizacion = {k: v for k, v in datos.model_dump().items() if v is not None}

    if not actualizacion:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No se enviaron campos para actualizar",
        )

    resultado = await ordenes_servicio_collection.find_one_and_update(
        {"_id": oid},
        {"$set": actualizacion},
        return_document=ReturnDocument.AFTER,
    )
    if not resultado:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Orden no encontrada",
        )
    return _serializar_doc(resultado)


@app.delete("/ordenes_servicio/{orden_id}", status_code=status.HTTP_204_NO_CONTENT)
async def eliminar_orden(orden_id: str):
    oid = _parse_object_id(orden_id)
    resultado = await ordenes_servicio_collection.delete_one({"_id": oid})
    if resultado.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Orden no encontrada",
        )
    return None


@app.get("/repuestos_usados", response_model=List[RepuestoUsadoResponse])
async def listar_repuestos():
    repuestos = await repuestos_usados_collection.find().to_list(length=1000)
    return [_serializar_doc(r) for r in repuestos]


@app.post(
    "/repuestos_usados",
    response_model=RepuestoUsadoResponse,
    status_code=status.HTTP_201_CREATED,
)
async def crear_repuesto(repuesto: RepuestoUsadoCreate):
    oid = _parse_object_id(repuesto.orden_id)
    orden = await ordenes_servicio_collection.find_one({"_id": oid})
    if not orden:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="La orden de servicio no existe",
        )
    datos = repuesto.model_dump()
    datos["orden_id"] = oid
    resultado = await repuestos_usados_collection.insert_one(datos)
    nuevo = await repuestos_usados_collection.find_one({"_id": resultado.inserted_id})
    return _serializar_doc(nuevo)


@app.get("/estadisticas")
async def estadisticas():
    total = await ordenes_servicio_collection.count_documents({})
    en_reparacion = await ordenes_servicio_collection.count_documents({"reparado": False})
    listos = await ordenes_servicio_collection.count_documents({"reparado": True})
    total_ops = await repuestos_usados_collection.count_documents({})
    return {
        "total_catalogo": total,
        "activos_disponibles": en_reparacion,
        "inactivos_agotados": listos,
        "total_operaciones": total_ops,
    }