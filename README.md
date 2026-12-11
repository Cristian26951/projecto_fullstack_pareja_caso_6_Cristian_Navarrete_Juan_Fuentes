# MotorTech - Gestion de taller automotriz

MotorTech es una aplicacion web full stack para gestionar las ordenes de servicio de un taller automotriz. Permite consultar, crear, editar y eliminar vehiculos registrados, llevar el control de su estado de reparacion y registrar los repuestos utilizados.

## Caracteristicas

- Gestion CRUD de ordenes de servicio.
- Control del estado reparado o en reparacion.
- Registro de repuestos usados asociados a una orden.
- Estadisticas generales del taller.
- Consumo de un servicio aliado para mostrar servicios disponibles.
- Interfaz adaptable con vistas de cliente y administrador.

## Arquitectura

La aplicacion sigue una arquitectura cliente-servidor:

```text
Navegador
   |
   | HTTP/JSON
   v
Frontend HTML, CSS y JavaScript
   |
   | API REST
   v
FastAPI + Uvicorn
   |
   | Motor Asyncio
   v
MongoDB
```

- `frontend/`: interfaz web estatica construida con HTML, CSS y JavaScript.
- `backend/`: API REST construida con FastAPI.
- `backend/main.py`: rutas y operaciones de la API.
- `backend/database.py`: conexion asincrona a MongoDB con Motor.
- `backend/models.py`: modelos y validaciones de datos con Pydantic.
- `requirements.txt`: dependencias de Python del backend.

## Enlaces de despliegue

- [Aplicacion en Vercel](https://projectofullstackparejacaso6cristiannavarr-git-8e24ec-sena-4dbd.vercel.app)
- [API principal en Render](https://projecto-fullstack-pareja-caso-6-ir3k.onrender.com)
- [Documentacion interactiva de la API](https://projecto-fullstack-pareja-caso-6-ir3k.onrender.com/docs)
- [Servicio aliado en Render](https://proyecto-nube-grupo-12-1.onrender.com/tickets)

## Requisitos

- Python 3.10 o superior.
- MongoDB local o una cadena de conexion de MongoDB.
- Un navegador web moderno.

## Ejecucion local

### 1. Clonar el repositorio

```powershell
git clone https://github.com/Cristian26951/projecto_fullstack_pareja_caso_6_Cristian_Navarrete_Juan_Fuentes.git
cd projecto_fullstack_pareja_caso_6_Cristian_Navarrete_Juan_Fuentes
```

### 2. Configurar el backend

Desde la raiz del proyecto, cree y active un entorno virtual:

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
```

Si PowerShell bloquea la activacion, puede usar:

```powershell
.\venv\Scripts\activate.bat
```

Configure las variables de entorno en un archivo `.env` dentro de la raiz o exportelas en la terminal:

```dotenv
MONGODB_URL=mongodb://localhost:27017
DATABASE_NAME=taller_automotriz_db
COLLECTION_NAME=ordenes_servicio
COLLECTION_2_NAME=repuestos_usados
```

Inicie la API:

```powershell
uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

La API quedara disponible en `http://127.0.0.1:8000` y su documentacion Swagger en `http://127.0.0.1:8000/docs`.

### 3. Ejecutar el frontend

Abra una segunda terminal en la raiz del repositorio y sirva los archivos estaticos:

```powershell
python -m http.server 5500 --directory frontend
```

Ingrese a `http://127.0.0.1:5500`.

Para usar la API local en lugar de la API publicada, defina la URL antes de cargar `app.js` en `frontend/index.html`:

```html
<script>
  window.MOTORTECH_API_BASE_URL = "http://127.0.0.1:8000";
</script>
<script src="app.js"></script>
```
