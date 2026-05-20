const express = require("express");
const { Pool } = require("pg");

const app = express();
const port = process.env.PORT || 3000;

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME || "hotel",
  user: process.env.DB_USER || "hotel",
  password: process.env.DB_PASSWORD || "hotel123"
});

app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

async function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function initDatabase() {
  for (let attempt = 1; attempt <= 20; attempt += 1) {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS reservas (
          id SERIAL PRIMARY KEY,
          hospede VARCHAR(120) NOT NULL,
          email VARCHAR(160) NOT NULL,
          quarto VARCHAR(40) NOT NULL,
          entrada DATE NOT NULL,
          saida DATE NOT NULL,
          status VARCHAR(30) NOT NULL DEFAULT 'Confirmada',
          observacoes TEXT,
          criada_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
      `);
      return;
    } catch (error) {
      console.log(`Banco indisponivel, tentativa ${attempt}/20...`);
      if (attempt === 20) throw error;
      await wait(3000);
    }
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatDate(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(new Date(value));
}

function pageTemplate({ reservas, mensagem }) {
  const rows = reservas
    .map(
      (reserva) => `
        <tr>
          <td>#${reserva.id}</td>
          <td>
            <strong>${escapeHtml(reserva.hospede)}</strong>
            <span>${escapeHtml(reserva.email)}</span>
          </td>
          <td>${escapeHtml(reserva.quarto)}</td>
          <td>${formatDate(reserva.entrada)}</td>
          <td>${formatDate(reserva.saida)}</td>
          <td><span class="badge">${escapeHtml(reserva.status)}</span></td>
          <td>${escapeHtml(reserva.observacoes || "-")}</td>
          <td class="actions">
            <form method="post" action="/reservas/${reserva.id}/status">
              <select name="status" aria-label="Status da reserva">
                ${["Confirmada", "Hospedado", "Finalizada", "Cancelada"]
                  .map((status) => `<option value="${status}" ${status === reserva.status ? "selected" : ""}>${status}</option>`)
                  .join("")}
              </select>
              <button type="submit">Atualizar</button>
            </form>
            <form method="post" action="/reservas/${reserva.id}/excluir">
              <button class="danger" type="submit">Excluir</button>
            </form>
          </td>
        </tr>
      `
    )
    .join("");

  return `<!doctype html>
  <html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Sistema de Reservas para Hotel</title>
    <link rel="stylesheet" href="/styles.css" />
  </head>
  <body>
    <main class="shell">
      <section class="hero">
        <div>
          <p class="eyebrow">Trabalho 02 - Cloud Computing</p>
          <h1>Sistema de Reservas para um Hotel</h1>
          <p>Aplicacao multicontainer com Node.js, PostgreSQL, Docker e Docker Compose.</p>
        </div>
        <div class="student">
          <span>Aluno</span>
          <strong>Guilherme Stein Zunino Sgrott</strong>
        </div>
      </section>

      ${mensagem ? `<div class="notice">${escapeHtml(mensagem)}</div>` : ""}

      <section class="layout">
        <form class="panel form" method="post" action="/reservas">
          <h2>Nova reserva</h2>
          <label>
            Hospede
            <input name="hospede" required maxlength="120" placeholder="Nome completo" />
          </label>
          <label>
            E-mail
            <input name="email" type="email" required maxlength="160" placeholder="cliente@email.com" />
          </label>
          <div class="grid">
            <label>
              Quarto
              <select name="quarto" required>
                <option>101 - Standard</option>
                <option>202 - Luxo</option>
                <option>303 - Familia</option>
                <option>404 - Suite Master</option>
              </select>
            </label>
            <label>
              Status
              <select name="status" required>
                <option>Confirmada</option>
                <option>Hospedado</option>
                <option>Finalizada</option>
                <option>Cancelada</option>
              </select>
            </label>
          </div>
          <div class="grid">
            <label>
              Entrada
              <input name="entrada" type="date" required />
            </label>
            <label>
              Saida
              <input name="saida" type="date" required />
            </label>
          </div>
          <label>
            Observacoes
            <textarea name="observacoes" rows="4" maxlength="500" placeholder="Ex.: cama extra, chegada tarde"></textarea>
          </label>
          <button class="primary" type="submit">Cadastrar reserva</button>
        </form>

        <section class="panel table-panel">
          <div class="table-header">
            <h2>Reservas cadastradas</h2>
            <span>${reservas.length} registro(s)</span>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Hospede</th>
                  <th>Quarto</th>
                  <th>Entrada</th>
                  <th>Saida</th>
                  <th>Status</th>
                  <th>Observacoes</th>
                  <th>Acoes</th>
                </tr>
              </thead>
              <tbody>
                ${rows || `<tr><td colspan="8" class="empty">Nenhuma reserva cadastrada ainda.</td></tr>`}
              </tbody>
            </table>
          </div>
        </section>
      </section>
    </main>
  </body>
  </html>`;
}

app.get("/", async (req, res, next) => {
  try {
    const result = await pool.query("SELECT * FROM reservas ORDER BY id DESC");
    res.send(pageTemplate({ reservas: result.rows, mensagem: req.query.mensagem }));
  } catch (error) {
    next(error);
  }
});

app.post("/reservas", async (req, res, next) => {
  const { hospede, email, quarto, entrada, saida, status, observacoes } = req.body;

  try {
    if (new Date(saida) <= new Date(entrada)) {
      return res.redirect("/?mensagem=A data de saida deve ser maior que a data de entrada.");
    }

    await pool.query(
      `INSERT INTO reservas (hospede, email, quarto, entrada, saida, status, observacoes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [hospede, email, quarto, entrada, saida, status, observacoes]
    );
    res.redirect("/?mensagem=Reserva cadastrada com sucesso.");
  } catch (error) {
    next(error);
  }
});

app.post("/reservas/:id/status", async (req, res, next) => {
  try {
    await pool.query("UPDATE reservas SET status = $1 WHERE id = $2", [req.body.status, req.params.id]);
    res.redirect("/?mensagem=Status atualizado.");
  } catch (error) {
    next(error);
  }
});

app.post("/reservas/:id/excluir", async (req, res, next) => {
  try {
    await pool.query("DELETE FROM reservas WHERE id = $1", [req.params.id]);
    res.redirect("/?mensagem=Reserva excluida.");
  } catch (error) {
    next(error);
  }
});

app.get("/health", async (req, res) => {
  await pool.query("SELECT 1");
  res.json({ status: "ok" });
});

app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).send("Erro interno da aplicacao. Verifique os logs do container.");
});

initDatabase()
  .then(() => {
    app.listen(port, () => {
      console.log(`Sistema de reservas rodando na porta ${port}`);
    });
  })
  .catch((error) => {
    console.error("Nao foi possivel iniciar a aplicacao:", error);
    process.exit(1);
  });
