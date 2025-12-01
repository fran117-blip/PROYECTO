<?php
header('Content-Type: application/json');
require 'conexion.php';

try {
    // Pedimos ID, Nombre, Correo y Rol (NO la contraseña, por seguridad)
    $sql = "SELECT id, nombre, correo, rol FROM usuarios ORDER BY nombre ASC";
    $stmt = $conn->prepare($sql);
    $stmt->execute();
    
    $usuarios = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo json_encode($usuarios);

} catch (PDOException $e) {
    echo json_encode([]);
}
?>