const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 3000;

// Crear carpeta temp si no existe
const uploadDir = path.join(__dirname, "temp");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
  console.log(`Carpeta creada: ${uploadDir}`);
}

// Configuracion de multer para guardar los archivos
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    // Guardamos con el nombre: student_{uid}_{timestamp}.jpg
    const uid = req.params.uid;
    const timestamp = Date.now();
    const ext = path.extname(file.originalname) || ".jpg";
    cb(null, `student_${uid}_${timestamp}${ext}`);
  },
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // Max 5MB
  },
});

// Middleware para loguear todos los requests
app.use((req, res, next) => {
  console.log(`\n========================================`);
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  console.log(`Headers relevantes:`);
  console.log(
    `  - Authorization: ${req.headers.authorization || "(no enviado)"}`,
  );
  console.log(
    `  - Content-Type: ${req.headers["content-type"] || "(no enviado)"}`,
  );
  console.log(
    `  - Content-Length: ${req.headers["content-length"] || "(no enviado)"}`,
  );
  next();
});

// Endpoint que simula el de SchoolAid
app.post("/api/student/:uid/photo", upload.single("photo"), (req, res) => {
  const uid = req.params.uid;

  console.log(`\n--- POST /api/student/${uid}/photo ---`);

  // Validar que llego el archivo
  if (!req.file) {
    console.log(`ERROR: No se recibio ningun archivo en el campo "photo"`);
    return res.status(400).json({
      success: false,
      message: 'No se recibio el archivo. El campo debe llamarse "photo".',
      uid: uid,
      received: {
        body: req.body,
        file: null,
      },
    });
  }

  // Info del archivo recibido
  const fileInfo = {
    originalName: req.file.originalname,
    savedAs: req.file.filename,
    mimetype: req.file.mimetype,
    sizeBytes: req.file.size,
    sizeReadable: `${(req.file.size / 1024).toFixed(2)} KB`,
    savedPath: req.file.path,
    fieldName: req.file.fieldname,
  };

  console.log(`Archivo recibido correctamente:`);
  console.log(`  - Nombre original: ${fileInfo.originalName}`);
  console.log(`  - Guardado como:   ${fileInfo.savedAs}`);
  console.log(`  - MIME type:       ${fileInfo.mimetype}`);
  console.log(`  - Tamano:          ${fileInfo.sizeReadable}`);
  console.log(`  - Ubicacion:       ${fileInfo.savedPath}`);

  // Respuesta exitosa emulando a SchoolAid
  res.status(200).json({
    success: true,
    message: "Foto recibida y guardada correctamente",
    uid: uid,
    file: fileInfo,
    timestamp: new Date().toISOString(),
  });
});

// Handler para errores de multer
app.use((err, req, res, next) => {
  console.log(`\nERROR:`, err.message);
  if (err instanceof multer.MulterError) {
    return res.status(400).json({
      success: false,
      message: `Error de upload: ${err.message}`,
      code: err.code,
    });
  }
  return res.status(500).json({
    success: false,
    message: err.message,
  });
});

// Endpoint de health check (util para verificar que la API esta viva)
app.get("/", (req, res) => {
  res.json({
    status: "ok",
    message: "API mock de SchoolAid corriendo",
    endpoints: ["POST /api/student/:uid/photo"],
    uploadDir: uploadDir,
  });
});

app.listen(PORT, () => {
  console.log(`\n===========================================`);
  console.log(`API mock de SchoolAid corriendo`);
  console.log(`URL: http://localhost:${PORT}`);
  console.log(`Endpoint: POST http://localhost:${PORT}/api/student/:uid/photo`);
  console.log(`Archivos se guardan en: ${uploadDir}`);
  console.log(`===========================================\n`);
});
