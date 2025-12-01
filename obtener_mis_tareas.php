<?php
header('Content-Type: application/json');
require 'conexion.php';

// Necesitamos saber quién pregunta (el correo del operador)
$correo = $_GET['correo'] ?? '';

try {
    // Traemos solo las tareas pendientes de ESE operador
    $sql = "SELECT * FROM tareas WHERE asignado_a = :correo AND estado = 'pendiente' ORDER BY fecha_limite ASC";
    $stmt = $conn->prepare($sql);
    $stmt->bindParam(':correo', $correo);
    $stmt->execute();
    
    $tareas = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo json_encode($tareas);
} catch (PDOException $e) {
    echo json_encode([]);
}
?>