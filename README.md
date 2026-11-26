# Vértice Veículos

Loja acadêmica de veículos com catálogo, galeria, carrinho e registro de pedidos. Os três modelos, preços e imagens são ilustrativos. O pagamento é simulado e a entrega é gratuita.

## Executar no Windows, macOS ou Linux

1. Instale o Node.js 24 ou superior. Confira a versão com `node -v`.
2. Extraia o ZIP. Abra no VS Code a pasta **loja-veiculos**, que contém **package.json**.
3. Abra o terminal nessa pasta e execute:

```sh
node backend/server.js
```

4. Acesse **http://localhost:8000** no navegador. Mantenha o terminal aberto. Para encerrar, pressione Ctrl+C.

O comando inicia a API e disponibiliza os arquivos do frontend na mesma origem. O projeto usa módulos nativos do Node e dispensa instalação de pacotes. O SQLite cria o arquivo **backend/dados/loja.sqlite** na primeira execução e preserva os pedidos entre reinicializações.

## Como o projeto funciona

| Arquivo | Responsabilidade |
| --- | --- |
| frontend/index.html e estilo.css | Estrutura e layout adaptável para celulares e computadores |
| frontend/app.js | Rotas do catálogo, detalhes, carrinho e confirmação |
| frontend/api.js | Comunicação com a API, formatação de valores e carrinho no navegador |
| frontend/checkout.js | Formulário de cliente, entrega e pagamento |
| frontend/imagens/ | Capa e três vistas locais de cada veículo |
| backend/server.js | Servidor HTTP, distribuição do frontend e rotas JSON |
| backend/loja.js | Cadastro, busca, cálculo e validação dos pedidos |
| backend/banco.js | Criação das tabelas e catálogo inicial |

A busca envia o termo à API e aceita nome ou categoria, inclusive sem acento. No carrinho, o navegador guarda apenas identificadores e quantidades. A cada cálculo, a API consulta o preço no banco e multiplica pela quantidade. Na confirmação, grava o pedido e suas linhas em uma única transação. A tabela itens_pedido guarda o nome e o preço unitário da data da compra.

## API

Envie pedidos POST com o cabeçalho **Content-Type: application/json**. Valores monetários são inteiros em centavos.

| Método | Caminho | Resultado |
| --- | --- | --- |
| GET | /api/produtos | Lista de veículos |
| GET | /api/produtos?q=seda | Busca por nome ou categoria |
| GET | /api/produtos/1 | Dados e caminhos das três imagens |
| POST | /api/produtos | Cadastra um veículo e devolve o produto (201) |
| POST | /api/carrinho | Devolve itens detalhados, subtotais e total (200) |
| POST | /api/pedidos | Valida e registra o pedido, devolvendo id e total (201) |

### Cadastrar um veículo

Copie três imagens diferentes para frontend/imagens, usando nomes simples sem espaços, com extensão PNG, JPG, JPEG ou WebP. Depois envie o JSON ao endpoint de cadastro. O exemplo reutiliza três arquivos existentes.

```json
{
  "nome": "Prisma Touring",
  "categoria": "Sedã",
  "descricao": "Sedã grafite com acabamento interno em tecido.",
  "preco": 13500000,
  "imagens": ["/imagens/veiculo-1-1.webp", "/imagens/veiculo-1-2.webp", "/imagens/veiculo-1-3.webp"]
}
```

### Calcular um carrinho

```json
{"itens":[{"produtoId":1,"quantidade":2}]}
```

### Finalizar um pedido

Exemplo com dados fictícios para testar localmente:

```json
{
  "nome":"Cliente de Teste", "cpf":"529.982.247-25", "email":"teste@example.com",
  "cep":"89580-000", "rua":"Rua Exemplo", "numero":"10", "bairro":"Centro",
  "cidade":"Fraiburgo", "uf":"SC", "pagamento":"Pix", "parcelas":1,
  "itens":[{"produtoId":1,"quantidade":2}]
}
```

O backend verifica os dígitos do CPF, formato do e-mail e CEP, UF, campos obrigatórios, tipos, quantidades de 1 a 99 e forma de pagamento. Pix e boleto têm uma parcela. Cartão admite de 1 a 12 parcelas simuladas. Falhas de validação retornam 400 e um objeto com a chave erro. Um ID de produto inexistente retorna 404.

## Roteiro para demonstrar

1. Pesquise **seda** e abra o Prisma GT. Alterne entre frente, lateral e traseira.
2. Adicione duas unidades. No carrinho, o total inicial será **R$ 299.800,00**. Modifique a quantidade e confira o novo total.
3. Abra a finalização e use os dados fictícios acima. Experimente um CPF inválido para observar a mensagem do backend e depois corrija.
4. Confirme e anote o número do pedido. Para conferir a persistência, abra o arquivo SQLite em um visualizador e execute:

```sql
SELECT p.id, p.pagamento, i.nome, i.quantidade,
       i.preco_unitario / 100.0 AS preco_reais, p.total / 100.0 AS total_reais
FROM pedidos AS p JOIN itens_pedido AS i ON i.pedido_id = p.id
ORDER BY p.id DESC;
```

## Verificar o banco relacional e o cadastro

Execute `npm test` na pasta que contém package.json. O teste inicia a loja em uma porta livre com um arquivo SQLite temporário, cadastra um veículo por POST, consulta o ID por GET e abre o banco para conferir o registro. Também verifica as chaves estrangeiras de itens_pedido para pedidos e produtos. Os dados da sua loja são preservados.
