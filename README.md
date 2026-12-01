# Biblioteca Universitaria — Aplicación Web

Cliente web del sistema de **Biblioteca Universitaria**, desarrollado con **React** y **React Router**. Se conecta a la API REST desplegada en Render e implementa Control de Acceso Basado en Roles (`USER` y `ADMIN`).

---

## Características Principales

### Autenticación y Seguridad
* **Doble encabezado de autenticación:** Todas las peticiones protegidas envían `x-api-token` (identificación del cliente) y `Authorization: Bearer <token>` (sesión JWT del usuario).
* **Rutas protegidas:** Guardianes `PrivateRoute` (requiere sesión activa) y `AdminRoute` (requiere rol `ADMIN`, redirigiendo a `/catalogo` si un usuario sin permisos intenta acceder).
* **Manejo de errores HTTP:** Limpieza automática de sesión y redirección a `/login` en errores `401 Unauthorized`, y alertas visuales de acceso restringido en `403 Forbidden`.

### Pantallas y Permisos por Rol
* **Catálogo (`/catalogo`):**
  * Búsqueda en tiempo real por título o autor y filtrado por categoría.
  * **`USER`:** Muestra el botón **Solicitar préstamo** en libros con existencias disponibles.
  * **`ADMIN`:** Oculta el botón de solicitud y muestra únicamente el estado de inventario (`Con stock` / `Sin stock`).
* **Crear y Editar Libros (`/crear-libro` — Solo `ADMIN`):**
  * Registro de nuevos libros (`POST /api/books`) con ISBN, título, autor, categoría y stock total.
  * Edición de libros existentes (`PUT /api/books/:id`) seleccionándolos desde la lista de libros recientes.
* **Préstamos y Devoluciones (`/mis-prestamos`):**
  * Buscador por título del libro, nombre de usuario o matrícula, además de filtros por estatus (`Todos`, `Prestados / Activos`, `Devueltos`).
  * **`ADMIN`:** Permite capturar observaciones y ejecutar **Registrar devolución** (`PATCH /api/loans/books/:id/return`).
* **Gestión de Usuarios (`/gestion-usuarios` — Solo `ADMIN`):**
  * Búsqueda por nombre o matrícula.
  * Cambio de rol entre `USER` y `ADMIN` (`PATCH /api/users/:id/role`).
  * Alternancia visual de estatus de cuenta entre `Activo` e `Inactivo`.

---

## Tecnologías Utilizadas
* **Frontend:** React, React Router DOM, JavaScript (ES6+)
* **Consumo de API:** Fetch API con resolución centralizada de tokens
* **Backend en la nube:** `https://proyecto-idgs9-v1.onrender.com`

---

## Estructura del Proyecto

```text
src/
├── components/
│   └── AppShell.jsx          # Barra lateral colapsable, cabecera y menú dinámico por rol
├── context/
│   └── AuthContext.jsx       # Estado global de sesión, login y logout
├── pages/
│   ├── Catalogo.jsx          # Catálogo con búsqueda, filtros y vista según rol
│   ├── CrearLibro.jsx        # Formulario de creación/edición y lista de recientes
│   ├── GestionUsuarios.jsx   # Tabla administrativa de usuarios, roles y estatus
│   └── MisPrestamos.jsx      # Historial de préstamos, buscador y registro de devoluciones
├── services/
│   ├── authUsersService.js   # Endpoints de usuarios (GET /api/users, PATCH rol)
│   ├── booksService.js       # Endpoints de libros (GET, POST, PUT)
│   └── loansService.js       # Endpoints de préstamos (GET, PATCH return)
└── App.jsx                   # Definición de rutas y guardianes de acceso
```

---

## Requisitos Previos
* **Node.js** v18 o superior
* **npm** v9 o superior
* **Git**

---

## Instalación y Ejecución Local

1. **Clonar el repositorio y entrar a la carpeta del proyecto:**
   ```bash
   git clone <URL_DEL_REPOSITORIO_WEB>
   cd <NOMBRE_CARPETA_WEB>
   ```

2. **Cambiar a la rama de trabajo (opcional):**
   ```bash
   git checkout feature/pantallas
   ```

3. **Instalar dependencias:**
   ```bash
   npm install
   ```

4. **Configurar variables de entorno:**
   Crea un archivo `.env` en la raíz del proyecto con la URL del backend:
   ```env
   VITE_API_URL=https://proyecto-idgs9-v1.onrender.com
   ```

5. **Iniciar el servidor de desarrollo:**
   ```bash
   npm run dev
   ```

6. **Abrir en el navegador:**
   Ingresa a la URL local que muestra la terminal (por lo general `http://localhost:5173`).