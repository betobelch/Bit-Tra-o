/*
 * Notas fictícias da demonstração. O conteúdo das listas é JSON puro; está em um
 * arquivo .js porque o navegador não deixa ler um .json quando a página é aberta
 * direto do disco.
 *
 * "diasAtras" é a idade da nota em relação a hoje: assim as datas não envelhecem.
 * Os CNPJs usam a raiz de teste 11.222.333 com filiais 9001 em diante e aparecem
 * no documento com a marca "(exemplo)".
 */

// As seis notas do botão "Carregar 6 notas de exemplo".
window.NOTAS_EXEMPLO = [
  {
    "arquivo": "nota-1042-papelaria.png",
    "fornecedor": "Papelaria Horizonte Exemplo Ltda",
    "cnpj": "11.222.333/9001-74",
    "numero": "1042",
    "diasAtras": 12,
    "formaPagamento": "Boleto bancário",
    "impostos": 277.68,
    "valorTotal": 2314.00,
    "itens": [
      { "descricao": "Papel sulfite A4, caixa", "quantidade": 10, "valorUnitario": 189.90, "valorTotal": 1899.00 },
      { "descricao": "Caneta esferográfica azul", "quantidade": 50, "valorUnitario": 1.80, "valorTotal": 90.00 },
      { "descricao": "Pasta suspensa", "quantidade": 100, "valorUnitario": 3.25, "valorTotal": 325.00 }
    ],
    "observacao": "Correta"
  },
  {
    "arquivo": "nota-778-embalagens.png",
    "fornecedor": "Embalagens Serra Azul Exemplo Ltda",
    "cnpj": "11.222.333/9002-55",
    "numero": "778",
    "diasAtras": 25,
    "formaPagamento": "Boleto bancário",
    "impostos": 253.37,
    "valorTotal": 2151.40,
    "itens": [
      { "descricao": "Caixa de papelão média", "quantidade": 300, "valorUnitario": 4.20, "valorTotal": 1260.00 },
      { "descricao": "Fita adesiva transparente", "quantidade": 48, "valorUnitario": 6.50, "valorTotal": 312.00 },
      { "descricao": "Plástico bolha, rolo", "quantidade": 6, "valorUnitario": 89.90, "valorTotal": 539.40 }
    ],
    "observacao": "Problema proposital: os itens somam R$ 2.111,40, R$ 40,00 a menos que o total"
  },
  {
    "arquivo": "nota-30915-transportes.png",
    "fornecedor": "Transportes Vale Verde Exemplo Ltda",
    "cnpj": "11.222.333/9003-36",
    "numero": "30915",
    "diasAtras": 48,
    "formaPagamento": "Pix",
    "impostos": 164.40,
    "valorTotal": 1370.00,
    "itens": [
      { "descricao": "Frete Porto Alegre a Caxias do Sul", "quantidade": 2, "valorUnitario": 640.00, "valorTotal": 1280.00 },
      { "descricao": "Taxa de coleta", "quantidade": 2, "valorUnitario": 45.00, "valorTotal": 90.00 }
    ],
    "observacao": "Correta"
  },
  {
    "arquivo": "nota-5521-limpeza.png",
    "fornecedor": "Limpeza Boa Vista Exemplo Ltda",
    "cnpj": "12.345.678/0001-00",
    "numero": "5521",
    "diasAtras": 70,
    "formaPagamento": "Cartão de crédito",
    "impostos": 80.64,
    "valorTotal": 672.00,
    "itens": [
      { "descricao": "Detergente neutro, galão", "quantidade": 24, "valorUnitario": 18.75, "valorTotal": 450.00 },
      { "descricao": "Luva de borracha, par", "quantidade": 30, "valorUnitario": 7.40, "valorTotal": 222.00 }
    ],
    "observacao": "Problema proposital: dígitos verificadores do CNPJ errados"
  },
  {
    "arquivo": "nota-1042-papelaria-reenvio.png",
    "fornecedor": "Papelaria Horizonte Exemplo Ltda",
    "cnpj": "11.222.333/9001-74",
    "numero": "1042",
    "diasAtras": 12,
    "formaPagamento": "Boleto bancário",
    "impostos": 277.68,
    "valorTotal": 2314.00,
    "itens": [
      { "descricao": "Papel sulfite A4, caixa", "quantidade": 10, "valorUnitario": 189.90, "valorTotal": 1899.00 },
      { "descricao": "Caneta esferográfica azul", "quantidade": 50, "valorUnitario": 1.80, "valorTotal": 90.00 },
      { "descricao": "Pasta suspensa", "quantidade": 100, "valorUnitario": 3.25, "valorTotal": 325.00 }
    ],
    "observacao": "Problema proposital: duplicata da primeira nota"
  },
  {
    "arquivo": "nota-2087-ferragens.png",
    "fornecedor": "Ferragens Dois Irmãos Exemplo Ltda",
    "cnpj": "11.222.333/9004-17",
    "numero": "2087",
    "diasAtras": 430,
    "formaPagamento": "Duplicata",
    "impostos": 70.90,
    "valorTotal": 590.80,
    "itens": [
      { "descricao": "Parafuso sextavado", "quantidade": 500, "valorUnitario": 0.38, "valorTotal": 190.00 },
      { "descricao": "Broca de aço rápido", "quantidade": 12, "valorUnitario": 21.90, "valorTotal": 262.80 },
      { "descricao": "Trena de cinco metros", "quantidade": 4, "valorUnitario": 34.50, "valorTotal": 138.00 }
    ],
    "observacao": "Problema proposital: emitida há mais de 12 meses"
  }
];

// Notas que viram arquivos para arrastar até a tela (ver exemplos/gerador.html).
window.NOTAS_ARQUIVO = [
  {
    "arquivo": "nota-correta.png",
    "fornecedor": "Informática Ponto Norte Exemplo Ltda",
    "cnpj": "11.222.333/9005-06",
    "numero": "6120",
    "diasAtras": 15,
    "formaPagamento": "Transferência bancária",
    "impostos": 324.66,
    "valorTotal": 2705.50,
    "itens": [
      { "descricao": "Mouse sem fio", "quantidade": 15, "valorUnitario": 62.00, "valorTotal": 930.00 },
      { "descricao": "Teclado padrão brasileiro", "quantidade": 15, "valorUnitario": 98.50, "valorTotal": 1477.50 },
      { "descricao": "Cabo de rede", "quantidade": 20, "valorUnitario": 14.90, "valorTotal": 298.00 }
    ],
    "observacao": "Correta"
  },
  {
    "arquivo": "nota-com-alerta.png",
    "fornecedor": "Café Montanha Exemplo Ltda",
    "cnpj": "11.222.333/9006-89",
    "numero": "415",
    "diasAtras": 20,
    "formaPagamento": "Boleto bancário",
    "impostos": 116.88,
    "valorTotal": 974.00,
    "itens": [
      { "descricao": "Café torrado em grãos", "quantidade": 12, "valorUnitario": 58.00, "valorTotal": 696.00 },
      { "descricao": "Filtro de papel", "quantidade": 20, "valorUnitario": 6.90, "valorTotal": 138.00 },
      { "descricao": "Açúcar cristal, fardo", "quantidade": 4, "valorUnitario": 35.00, "valorTotal": 100.00 }
    ],
    "observacao": "Problema proposital: o item 3 deveria ser R$ 140,00, e a soma fica R$ 40,00 abaixo do total"
  },
  {
    "arquivo": "nota-em-pdf.pdf",
    "fornecedor": "Gráfica Bom Traçado Exemplo Ltda",
    "cnpj": "11.222.333/9007-60",
    "numero": "3304",
    "diasAtras": 17,
    "formaPagamento": "Pix",
    "impostos": 130.80,
    "valorTotal": 1090.00,
    "itens": [
      { "descricao": "Cartão de visita, milheiro", "quantidade": 2, "valorUnitario": 120.00, "valorTotal": 240.00 },
      { "descricao": "Folheto colorido", "quantidade": 1000, "valorUnitario": 0.85, "valorTotal": 850.00 }
    ],
    "observacao": "Correta, em PDF com texto"
  }
];
