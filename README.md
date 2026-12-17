# Mensalidades — Gestor de Subscrições Pessoais

Aplicação mobile em **React Native + Expo (TypeScript)** para gerir mensalidades e subscrições fixas pessoais, em **português europeu (PT-PT)**, modo escuro (*dark mode*) e valores em euros (€).

Os dados ficam guardados **100% localmente** no dispositivo (`AsyncStorage`) sem backend nem conta, com notificações locais 2 dias antes de cada pagamento (`expo-notifications`) e pronta a compilar um ficheiro **`.ipa` não assinado** via **GitHub Actions (macOS)** para instalar no iPhone com o **Sideloadly** no Windows.

---

## Funcionalidades

- **Dashboard inicial (Resumo/Lista)**
  - Total mensal estimado (incluindo o peso proporcional de subscrições anuais divididas por 12) e total anual estimado.
  - Valor restante por pagar no mês atual e poupança potencial nas subscrições marcadas como **"A cancelar"**.
  - Lista ordenada automaticamente pelo **próximo dia de pagamento**.
  - **Destaque visual** (banner de aviso + borda âmbar) para pagamentos que vencem nos **próximos 3 dias**.
  - Filtros rápidos: *Todas*, *Próx. 3 dias*, *Por pagar*, *Pagas* e *A cancelar*.
- **Gestão completa (CRUD)**
  - Nome do serviço, valor (€), ciclo de faturação (*Mensal* / *Anual*), dia de débito (1–31; mês de renovação nas anuais), categoria (*Subscrições Digitais*, *Telecomunicações*, *Ginásio & Saúde*, *Transportes*, *Outros*), método de pagamento (*Cartão principal*, *MB WAY*, *Débito direto*, *PayPal* ou personalizado), estado (*Essencial*, *Usado frequentemente*, *A cancelar*) e notas opcionais.
  - Botão rápido **"Marcar pago este mês"** (avança o ciclo seguinte e remove o alerta urgente até ao próximo período).
- **Persistência local e notificações**
  - Dados guardados localmente com `@react-native-async-storage/async-storage`.
  - Lembretes locais agendados com `expo-notifications` **2 dias antes** de cada data de débito, com escolha da hora preferida e botão de teste.
- **Definições e cópias de segurança (JSON)**
  - Ativar/desativar notificações e configurar a hora dos avisos.
  - **Exportar** backup em ficheiro `.json` (via partilha nativa do iOS / Ficheiros / iCloud) ou copiar JSON.
  - **Importar** backup a partir de ficheiro `.json` ou colando o texto JSON.
  - Distribuição mensal de gastos por categoria, opção de carregar 5 exemplos PT-PT ou limpar todos os dados.

---

## Requisitos locais

- **Node.js 20+** (recomendado Node 22 LTS)
- **npm 10+**
- *(Opcional)* App **Expo Go** no iPhone para testar rapidamente durante o desenvolvimento

---

## Como testar localmente (Windows / macOS / Linux)

```bash
# 1. Entrar na pasta do projeto
cd gestor-mensalidades

# 2. Instalar dependências
npm install

# 3. Verificar tipos TypeScript
npm run typecheck

# 4. Correr testes unitários (cálculos, datas e backup JSON)
npm test

# 5. Iniciar o servidor de desenvolvimento Expo
npx expo start
```

Depois de executar `npx expo start`:
- **No iPhone (Expo Go):** lê o código QR com a câmara do iPhone (garante que o PC e o iPhone estão na mesma rede Wi-Fi; se necessário usa `npx expo start --tunnel`).
- **No browser (pré-visualização rápida):** prime `w` no terminal ou executa `npm run web` *(nota: notificações locais nativas funcionam apenas em iOS/Android)*.

---

## Como gerar o `.ipa` no GitHub Actions e instalar no iPhone com Sideloadly (Windows)

O repositório já inclui o workflow [`.github/workflows/build-ipa.yml`](.github/workflows/build-ipa.yml) configurado para `macos-latest`.

### Passo 1 — Enviar o projeto para o GitHub

1. Cria um repositório no GitHub (público ou privado).
2. Na pasta `gestor-mensalidades`, inicializa o Git e faz push:

```bash
git init
git add .
git commit -m "Versão inicial do gestor de mensalidades"
git branch -M main
git remote add origin https://github.com/<TEU-UTILIZADOR>/<TEU-REPOSITORIO>.git
git push -u origin main
```

> **Importante:** garante que o ficheiro `package-lock.json` é enviado no commit, pois o workflow usa `npm ci`.

### Passo 2 — Obter o ficheiro `.ipa` no GitHub Actions

1. Abre o teu repositório no GitHub e clica no separador **Actions**.
2. O workflow **Build Unsigned iOS IPA (Sideloadly)** inicia automaticamente após o push para `main` (também podes executá-lo manualmente a qualquer momento clicando em **Run workflow**).
3. Aguarda que o job **Compilar .ipa não assinado (iOS)** termine (normalmente ~8–15 minutos no runner `macos-latest`).
4. Abre a execução concluída, desce até **Artifacts** e transfere **`Mensalidades-unsigned-ipa`**.
5. Extrai o ficheiro `.zip` transferido — lá dentro estará o **`Mensalidades-unsigned.ipa`**.

### Passo 3 — Instalar no iPhone através do Sideloadly (Windows)

1. No Windows, instala o **iTunes** (versão direta da Apple, não da Microsoft Store) ou **Apple Devices** e o **Sideloadly** (https://sideloadly.io).
2. Liga o iPhone ao PC por cabo USB e toca em **Confiar** no ecrã do iPhone.
3. Abre o **Sideloadly**:
   - Confirma que o teu iPhone aparece selecionado em **iDevice**.
   - Arrasta o ficheiro **`Mensalidades-unsigned.ipa`** para o ícone **IPA**.
   - Introduz o teu **Apple ID** (é usado apenas para assinar localmente o `.ipa`).
   - Clica em **Start** e introduz a palavra-passe / código 2FA se solicitado.
4. Quando concluir (`Done.`), no iPhone:
   - Vai a **Definições → Geral → VPN e gestão de dispositivos**, toca no teu Apple ID e escolhe **Confiar**.
   - Se o iOS pedir (iOS 16+), ativa **Definições → Privacidade e segurança → Modo de programador** e reinicia o iPhone.
5. Abre a app **Mensalidades** no ecrã inicial e permite as notificações quando solicitado!

> **Nota sobre contas Apple gratuitas:** aplicações instaladas via Sideloadly com Apple ID gratuito expiram ao fim de 7 dias. O Sideloadly suporta renovação automática por Wi-Fi (*Automatic Refresh*) para renovar a assinatura sem perder os teus dados guardados no dispositivo.

---

## Estrutura do projeto

```text
gestor-mensalidades/
├── .github/
│   └── workflows/
│       └── build-ipa.yml        # Workflow macOS para gerar .ipa não assinado
├── assets/                      # Ícones e splash screen
├── src/
│   ├── components/              # SummaryHeader, SubscriptionCard, FilterBar, EmptyState, JsonBackupModal
│   ├── context/                 # SubscriptionsContext (estado global + persistência + notificações)
│   ├── screens/                 # DashboardScreen, SubscriptionFormModal, SettingsScreen
│   ├── services/                # storage.ts (AsyncStorage) e notifications.ts (expo-notifications)
│   ├── theme/                   # Paleta dark mode e metadados de categorias/estados
│   ├── types/                   # Tipos TypeScript do domínio
│   └── utils/                   # Cálculos €/datas/backup + testes unitários
├── App.tsx                      # Navegação principal (Resumo | + | Definições)
├── app.json                     # Configuração Expo / iOS / plugins
└── package.json
```
