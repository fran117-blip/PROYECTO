<?php
header('Content-Type: application/json');
require 'conexion.php';

$input = json_decode(file_get_contents("php://input"), true);

try {
    // 1. Validamos si viene fecha proxima o si la dejamos en NULL
    // Si está vacía "", la convertimos a NULL para MySQL
    $fechaProx = !empty($input['fechaProximo']) ? $input['fechaProximo'] : null;

    // 2. Agregamos la columna 'fecha_proximo' al SQL
    $sql = "INSERT INTO reportes (fecha, maquina, tipo, descripcion, operador, correo_operador, foto, fecha_proximo) 
            VALUES (:fecha, :maquina, :tipo, :desc, :operador, :correo, :foto, :prox)";
    
    $stmt = $conn->prepare($sql);
    
    $stmt->bindParam(':fecha', $input['fecha']);
    $stmt->bindParam(':maquina', $input['maquina']);
    $stmt->bindParam(':tipo', $input['tipo']);
    $stmt->bindParam(':desc', $input['descripcion']);
    $stmt->bindParam(':operador', $input['operador']);
    $stmt->bindParam(':correo', $input['correoOperador']);
    $stmt->bindParam(':foto', $input['foto']);
    
    // 3. Asignamos la nueva fecha
    $stmt->bindParam(':prox', $fechaProx); 
    
    $stmt->execute();
    
    echo json_encode(["success" => true, "message" => "Guardado exitoso"]);

} catch (PDOException $e) {
    echo json_encode(["success" => false, "message" => "Error BD: " . $e->getMessage()]);
}
?>