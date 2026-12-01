<?php
/**
 * logout.php - Thin Controller (Endpoint de Logout)
 */

require_once __DIR__ . '/auth.php';

iniciarApi();

// Só POST: evita que um simples link/imagem de outro site deslogue o usuário (CSRF de logout)
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    responderJson(['sucesso' => false, 'erro' => 'Método não permitido. Use POST.'], 405);
}

encerrarSessao();

responderJson([
    'sucesso'  => true,
    'mensagem' => 'Sessão encerrada com sucesso.',
]);
