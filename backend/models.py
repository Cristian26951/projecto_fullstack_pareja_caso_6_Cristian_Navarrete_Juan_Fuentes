from typing import Annotated, Optional
from bson import ObjectId
from pydantic import BaseModel, ConfigDict, Field, field_validator
from pydantic_core import core_schema


def _validar_https(value: str) -> str:
    # La guía exige solo enlaces públicos https://, nunca Base64 ni binarios
    if not value.startswith("https://"):
        raise ValueError("imagen_url debe ser un enlace público que empiece con https://")
    return value


class _ObjectIdPydanticAnnotation:

    @classmethod
    def __get_pydantic_core_schema__(cls, _source_type, _handler):
        def validate(v):
            if isinstance(v, ObjectId):
                return str(v)
            if isinstance(v, str) and ObjectId.is_valid(v):
                return v.lower()
            raise ValueError("ID inválido de MongoDB (ObjectId)")

        return core_schema.json_or_python_schema(
            json_schema=core_schema.str_schema(),
            python_schema=core_schema.no_info_plain_validator_function(validate),
            serialization=core_schema.to_string_ser_schema(),
        )


PyObjectId = Annotated[str, _ObjectIdPydanticAnnotation]


# ---------------- COLECCIÓN 1: ordenes_servicio ----------------
class OrdenTallerBase(BaseModel):
    placa: str = Field(..., min_length=2, max_length=100, description="Placa del vehículo", examples=["LOK-963"])
    vehiculo_modelo: str = Field(..., min_length=2, max_length=150, description="Modelo del vehículo", examples=["Pontiac Firebird"])
    falla_reportada: str = Field(..., min_length=2, max_length=500, description="Falla que presenta", examples=["Transmisión rota"])
    reparado: bool = Field(default=False, description="Estado de reparación")
    imagen_url: str = Field(
        default="https://images.unsplash.com/photo-1493238792000-8113da705763",
        min_length=10,
        max_length=500,
        description="URL pública (https://) de la imagen del vehículo",
        examples=["https://images.unsplash.com/photo-1493238792000-8113da705763"],
    )

    @field_validator("imagen_url")
    @classmethod
    def validar_imagen_url(cls, value: str) -> str:
        if not value:
            return "https://images.unsplash.com/photo-1493238792000-8113da705763"
        return _validar_https(value)


class OrdenTallerCreate(OrdenTallerBase):
    pass


class OrdenTallerUpdate(BaseModel):
    placa: Optional[str] = Field(default=None, min_length=2, max_length=100)
    vehiculo_modelo: Optional[str] = Field(default=None, min_length=2, max_length=150)
    falla_reportada: Optional[str] = Field(default=None, min_length=2, max_length=500)
    reparado: Optional[bool] = None
    imagen_url: Optional[str] = Field(default=None, min_length=10, max_length=500)

    @field_validator("imagen_url")
    @classmethod
    def validar_imagen_url(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        if not value:
            return "https://images.unsplash.com/photo-1493238792000-8113da705763"
        return _validar_https(value)


class OrdenTallerResponse(OrdenTallerBase):
    model_config = ConfigDict(populate_by_name=True)

    id: Optional[PyObjectId] = Field(default=None, alias="_id")


# ---------------- COLECCIÓN 2: repuestos_usados ----------------
class RepuestoUsadoBase(BaseModel):
    orden_id: str = Field(
        ...,
        min_length=24,
        max_length=24,
        description="ID (_id de MongoDB) de la orden de servicio asociada",
        examples=["665f1c2e8b3a4d0012ab34cd"],
    )
    repuesto: str = Field(
        ...,
        min_length=2,
        max_length=150,
        description="Nombre del repuesto utilizado",
        examples=["Filtro de aceite"],
    )
    cantidad: int = Field(
        ...,
        gt=0,
        description="Cantidad de unidades usadas",
        examples=[2],
    )
    costo: float = Field(
        ...,
        gt=0,
        description="Costo del repuesto",
        examples=[45000],
    )


class RepuestoUsadoCreate(RepuestoUsadoBase):
    pass


class RepuestoUsadoUpdate(BaseModel):
    repuesto: Optional[str] = Field(default=None, min_length=2, max_length=150)
    cantidad: Optional[int] = Field(default=None, gt=0)
    costo: Optional[float] = Field(default=None, gt=0)


class RepuestoUsadoResponse(RepuestoUsadoBase):
    model_config = ConfigDict(populate_by_name=True)

    id: Optional[PyObjectId] = Field(default=None, alias="_id")