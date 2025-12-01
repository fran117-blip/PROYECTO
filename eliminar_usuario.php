<?php
header('Content-Type: application/json');
require 'conexion.php';

$input = json_decode(file_get_contents("php://input"), true);
$id = $input['id'] ?? null;

if (!$id) {
    echo json_encode(["success" => false, "message" => "Falta ID"]);
    exit;
}

try {
    // IMPORTANTE: Aquí podrías agregar una validación para no borrarte a ti mismo
    // pero por ahora lo dejaremos simple. ¡Ten cuidado al borrar!

    $sql = "DELETE FROM usuarios WHERE id = :id";
    $stmt = $conn->prepare($sql);
    $stmt->bindParam(':id', $id);
    
    if ($stmt->execute()) {
        echo json_encode(["success" => true]);
    } else {
        echo json_encode(["success" => false, "message" => "Error al eliminar"]);
    }

} catch (PDOException $e) {
    echo json_encode(["success" => false, "message" => "Error BD: " . $e->getMessage()]);
}
?>