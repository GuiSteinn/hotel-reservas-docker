# Sistema de Reservas para um Hotel

Projeto desenvolvido para o Trabalho 02 de Cloud Computing.

Aluno: **Guilherme Stein Zunino Sgrott**

## Descrição

Aplicação web simples para gerenciar reservas de um hotel. O sistema permite cadastrar reservas, consultar reservas cadastradas, atualizar o status e excluir registros. Os dados ficam salvos em um banco PostgreSQL executado em container separado.

## Tecnologias utilizadas

- Node.js
- Express
- PostgreSQL
- Docker
- Docker Compose

## Arquitetura

A solução usa dois containers principais:

- `hotel_reservas_app`: aplicação Node.js/Express com interface web.
- `hotel_reservas_db`: banco PostgreSQL.

Os containers se comunicam pela rede Docker `hotel_network`. O banco usa o volume `hotel_postgres_data`, garantindo persistência mesmo quando os containers são reiniciados.

Fluxo:

```text
Navegador -> porta 8080 -> container app -> rede Docker -> container PostgreSQL -> volume Docker
```

## Estrutura do projeto

```text
.
├── app/
│   ├── public/
│   ├── package.json
│   └── server.js
├── evidencias/
├── Dockerfile
├── docker-compose.yml
├── .env.example
└── README.md
```

## Portas utilizadas

- Aplicacao: `8080` no computador, mapeada para `3000` no container.
- PostgreSQL: `5432`.

## Variaveis de ambiente

Crie um arquivo `.env` a partir do exemplo:

```bash
cp .env.example .env
```

Variaveis:

```env
DOCKERHUB_USERNAME=seu-usuario-dockerhub
POSTGRES_DB=hotel
POSTGRES_USER=hotel
POSTGRES_PASSWORD=hotel123
```

No Windows PowerShell, se nao tiver o comando `cp`, use:

```powershell
Copy-Item .env.example .env
```

## Executando localmente com Docker Compose

No terminal, dentro da pasta do projeto:

```bash
docker compose up --build
```

Acesse:

```text
http://localhost:8080
```

Para parar:

```bash
docker compose down
```

Para parar sem apagar o volume:

```bash
docker compose down
```

Para apagar tambem o volume do banco:

```bash
docker compose down -v
```

Se estiver usando Windows, abra o Docker Desktop antes de executar os comandos. Caso precise de um roteiro mais guiado, consulte [GUIA-PASSO-A-PASSO.md](GUIA-PASSO-A-PASSO.md).

## Comandos para evidencias

Build da imagem:

```bash
docker compose build
```

Listar imagens:

```bash
docker images
```

Subir containers:

```bash
docker compose up
```

Listar containers:

```bash
docker ps
```

Listar volumes:

```bash
docker volume ls
```

Testar persistencia:

```bash
docker compose down
docker compose up -d
```

Depois abra `http://localhost:8080` e confirme que as reservas cadastradas continuam aparecendo.

## Publicando no DockerHub

Entre no DockerHub:

```bash
docker login
```

Defina seu usuario no arquivo `.env`:

```env
DOCKERHUB_USERNAME=seu-usuario-dockerhub
```

Construa a imagem:

```bash
docker compose build
```

Envie para o DockerHub:

```bash
docker push seu-usuario-dockerhub/hotel-reservas:latest
```

Depois confira a pagina publica da imagem no DockerHub.

## O que explicar ao professor

- A aplicacao e o banco rodam em containers separados.
- O Docker Compose cria a rede, sobe os containers e configura variaveis de ambiente.
- O container `app` acessa o banco usando o host `db`, que e o nome do servico no Compose.
- O volume `hotel_postgres_data` mantem os dados do PostgreSQL.
- A imagem da aplicacao pode ser publicada no DockerHub e baixada novamente em outro computador.
