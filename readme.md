# API REST - Gestión de Archivos y Usuarios con JWT

API RESTful desarrollada con Node.js y Express que implementa autenticación JWT, gestión de usuarios y subida de archivos.

## Características

- Autenticación con JSON Web Tokens (JWT)
- Sistema de registro y login de usuarios
- Subida, descarga y eliminación de archivos
- Protección de rutas mediante middleware JWT
- Validación de tipos y tamaños de archivos
- Almacenamiento seguro de contraseñas con bcrypt
- Arquitectura modular y escalable
- Manejo de errores robusto

## Requisitos Previos

- Node.js v14 o superior
- npm o yarn

## Instalación

1. Clonar el repositorio o descargar los archivos del proyecto

2. Instalar las dependencias:
```bash
npm install
```

3. Crear un archivo `.env` con la plantilla `.env.example`:
```bash
cp .env.example .env
```

4. Configurar las variables de entorno en `.env`:
```env
PORT=3000
JWT_SECRET=secretito
JWT_EXPIRES_IN=1h
NODE_ENV=development
```

**IMPORTANTE**: Generar un JWT_SECRET seguro usando:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```
Luego reemplazar en el .env

## Estructura del Proyecto

```
proyecto/
├── app.js                      # Servidor principal
├── package.json                # Dependencias y scripts
├── .env                        # Variables de entorno (no incluir en git)
├── .env.example               # Ejemplo de variables de entorno
├── controllers/
│   ├── userController.js      # Lógica de usuarios
│   └── fileController.js      # Lógica de archivos
├── routes/
│   ├── userRoutes.js          # Rutas de usuarios
│   └── fileRoutes.js          # Rutas de archivos
├── middleware/
│   └── authMiddleware.js      # Middleware de autenticación JWT
├── data/                      # Base de datos JSON (se crea automáticamente)
│   ├── users.json
│   └── files.json
└── uploads/                   # Archivos subidos (se crea automáticamente)
```

## Ejecutar la Aplicación

### Modo desarrollo (con nodemon):
```bash
npm run dev
```

### Modo producción:
```bash
npm start
```

El servidor se ejecutará en `http://localhost:3000`

## Endpoints de la API

### Rutas Públicas

#### 1. Registro de Usuario
- **POST** `/api/users/register`
- **Body (JSON)**:
```json
{
  "username": "usuario123",
  "email": "usuario@example.com",
  "password": "password123",
  "fullName": "Nombre Completo"
}
```
- **Respuesta exitosa (201)**:
```json
{
  "success": true,
  "message": "Usuario registrado exitosamente",
  "data": {
    "user": {
      "id": "1234567890",
      "username": "usuario123",
      "email": "usuario@example.com",
      "fullName": "Nombre Completo",
      "createdAt": "2024-01-01T00:00:00.000Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### 2. Login de Usuario
- **POST** `/api/users/login`
- **Body (JSON)**:
```json
{
  "email": "usuario@example.com",
  "password": "password123"
}
```
- **Respuesta exitosa (200)**:
```json
{
  "success": true,
  "message": "Login exitoso",
  "data": {
    "user": { ... },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Rutas Protegidas (requieren JWT)

**Nota**: Todas las rutas protegidas requieren el header:
```
Authorization: Bearer TU_TOKEN_AQUI
```

#### 3. Obtener Perfil
- **GET** `/api/users/profile`
- **Headers**: `Authorization: Bearer TOKEN`
- **Respuesta (200)**:
```json
{
  "success": true,
  "data": {
    "id": "1234567890",
    "username": "usuario123",
    "email": "usuario@example.com",
    "fullName": "Nombre Completo"
  }
}
```

#### 4. Actualizar Perfil
- **PUT** `/api/users/profile`
- **Headers**: `Authorization: Bearer TOKEN`
- **Body (JSON)**:
```json
{
  "fullName": "Nuevo Nombre",
  "email": "nuevo@email.com"
}
```

#### 5. Listar Todos los Usuarios
- **GET** `/api/users/`
- **Headers**: `Authorization: Bearer TOKEN`

#### 6. Eliminar Usuario
- **DELETE** `/api/users/:id`
- **Headers**: `Authorization: Bearer TOKEN`

#### 7. Subir Archivo
- **POST** `/api/files/upload`
- **Headers**: `Authorization: Bearer TOKEN`
- **Body (form-data)**:
  - Key: `file`
  - Value: [Seleccionar archivo]
- **Tipos permitidos**: jpg, png, gif, webp, pdf, doc, docx, txt, zip
- **Tamaño máximo**: 50MB
- **Respuesta (201)**:
```json
{
  "success": true,
  "message": "Archivo subido exitosamente",
  "data": {
    "id": "1234567890",
    "originalName": "documento.pdf",
    "fileName": "1234567890-documento.pdf",
    "size": 1024000,
    "mimeType": "application/pdf",
    "uploadedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

#### 8. Listar Archivos del Usuario
- **GET** `/api/files/`
- **Headers**: `Authorization: Bearer TOKEN`
- **Respuesta (200)**:
```json
{
  "success": true,
  "count": 2,
  "data": [
    {
      "id": "1234567890",
      "originalName": "documento.pdf",
      "fileName": "1234567890-documento.pdf",
      "size": 1024000,
      "mimeType": "application/pdf",
      "uploadedAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

#### 9. Descargar Archivo
- **GET** `/api/files/:filename`
- **Headers**: `Authorization: Bearer TOKEN`
- **Ejemplo**: `/api/files/1234567890-documento.pdf`
- **Respuesta**: Descarga el archivo

#### 10. Eliminar Archivo
- **DELETE** `/api/files/:filename`
- **Headers**: `Authorization: Bearer TOKEN`
- **Respuesta (200)**:
```json
{
  "success": true,
  "message": "Archivo eliminado exitosamente"
}
```

## Códigos de Estado HTTP

- **200**: OK - Solicitud exitosa
- **201**: Created - Recurso creado exitosamente
- **400**: Bad Request - Error en los datos enviados
- **401**: Unauthorized - No autenticado o token inválido
- **403**: Forbidden - No tienes permisos
- **404**: Not Found - Recurso no encontrado
- **500**: Internal Server Error - Error del servidor

## Probar la API con Postman

### 1. Registro de Usuario
```
POST http://localhost:3000/api/users/register
Content-Type: application/json

{
  "username": "juan",
  "email": "juan@example.com",
  "password": "123456",
  "fullName": "Juan Pérez"
}
```

### 2. Login
```
POST http://localhost:3000/api/users/login
Content-Type: application/json

{
  "email": "juan@example.com",
  "password": "123456"
}
```
**Guarda el token de la respuesta**

### 3. Subir Archivo
```
POST http://localhost:3000/api/files/upload
Authorization: Bearer TU_TOKEN_AQUI
Content-Type: multipart/form-data

[En Postman: Body > form-data]
Key: file (tipo: File)
Value: [Selecciona un archivo]
```

### 4. Listar Archivos
```
GET http://localhost:3000/api/files/
Authorization: Bearer TU_TOKEN_AQUI
```

## Seguridad

- Las contraseñas se hashean con bcrypt antes de almacenarse
- Los tokens JWT tienen expiración configurable
- Las rutas sensibles están protegidas con middleware de autenticación
- Validación de tipos y tamaños de archivos
- Los usuarios solo pueden acceder a sus propios archivos

## Solución de Problemas

### Error: JWT_SECRET no definido
- Verificar que el archivo `.env` existe
- Asegurarse de que `JWT_SECRET` está configurado en `.env`

### Error: Cannot find module
- Ejecutar `npm install` para instalar todas las dependencias

### Error al subir archivos
- Verificar que el directorio `uploads/` tenga permisos de escritura
- Confirma que el archivo no excede los 50MB

## Autor

Jorge Garrido

## Licencia

ISC