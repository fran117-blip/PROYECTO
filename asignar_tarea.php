<?php
header('Content-Type: application/json');
require 'conexion.php';

$input = json_decode(file_get_contents("php://input"), true);

try {
    $sql = "INSERT INTO tareas (titulo, descripcion, asignado_a, fecha_limite, prioridad) 
            VALUES (:tit, :desc, :asig, :fecha, :prio)";
    
    $stmt = $conn->prepare($sql);
    $stmt->execute([
        ':tit' => $input['titulo'],
        ':desc' => $input['descripcion'],
        ':asig' => $input['operador'],
        ':fecha' => $input['fecha'],
        ':prio' => $input['prioridad']
    ]);
    
    echo json_encode(["success" => true]);
} catch (PDOException $e) {
    echo json_encode(["success" => false, "message" => $e->getMessage()]);
}
?>