<?php
header('Content-Type: application/json');
require 'conexion.php';

// 1. Recibir datos
$input = json_decode(file_get_contents("php://input"), true);

$nombre = $input['nombre'] ?? '';
$correo = $input['correo'] ?? '';
$password = $input['password'] ?? '';
$rol = $input['rol'] ?? 'operador';

// 2. Validar que no falten datos
if(empty($nombre) || empty($correo) || empty($password)) {
    echo json_encode(["success" => false, "message" => "Faltan datos obligatorios."]);
    exit;
}

try {
    // 3. Revisar si el correo YA existe para no duplicarlo
    $check = $conn->prepare("SELECT id FROM usuarios WHERE correo = :correo");
    $check->bindParam(':correo', $correo);
    $check->execute();
    
    if($check->rowCount() > 0) {
        echo json_encode(["success" => false, "message" => "El correo ya está registrado."]);
        exit;
    }

    // 4. Encriptar la contraseña (Seguridad)
    $pass_encriptada = password_hash($password, PASSWORD_DEFAULT);

    // 5. Guardar en la Base de Datos
    $sql = "INSERT INTO usuarios (nombre, correo, password, rol) VALUES (:nom, :corr, :pass, :rol)";
    $stmt = $conn->prepare($sql);
    $stmt->execute([
        ':nom' => $nombre,
        ':corr' => $correo,
        ':pass' => $pass_encriptada,
        ':rol' => $rol
    ]);

    echo json_encode(["success" => true, "message" => "Usuario creado exitosamente."]);

} catch (PDOException $e) {
    echo json_encode(["success" => false, "message" => "Error BD: " . $e->getMessage()]);
}
?>