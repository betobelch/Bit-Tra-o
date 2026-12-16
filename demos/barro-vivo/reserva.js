// Formulário de demonstração: não envia dados para lugar nenhum.
// Para uso real, troque este trecho pela chamada ao seu back-end ou serviço de formulários.
document.getElementById('form-reserva').addEventListener('submit', function (event) {
  event.preventDefault();
  document.getElementById('form-status').textContent =
    'Este é um formulário de exemplo e não envia dados.';
});
