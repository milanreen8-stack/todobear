// Material 3 Expressive für die To-Do-App (todo-app-listen, todo-app-einkauf): Farbrollen dunkel/hell, Roboto Flex
// (von der Integration ausgeliefert), gewellte Formen. Die HA-Variablen werden im Shadow-DOM auf die
// Farbrollen umgelegt, damit alle bestehenden Regeln automatisch passen.
const FUE_M3_KEKS = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28"><path d="M14.0 0.4L15.5 1.2L16.7 2.8L17.7 3.9L19.2 3.7L21.1 3.2L22.7 3.6L23.4 5.1L23.2 7.1L23.4 8.6L24.6 9.4L26.4 10.3L27.4 11.6L26.9 13.2L25.5 14.7L24.6 15.9L25.0 17.3L25.8 19.1L25.8 20.8L24.3 21.7L22.4 21.9L20.9 22.3L20.3 23.6L19.8 25.5L18.7 26.8L17.0 26.6L15.3 25.4L14.0 24.8L12.7 25.4L11.0 26.6L9.3 26.8L8.2 25.5L7.7 23.6L7.1 22.3L5.6 21.9L3.7 21.7L2.2 20.8L2.2 19.1L3.0 17.3L3.4 15.9L2.5 14.7L1.1 13.2L0.6 11.6L1.6 10.3L3.4 9.4L4.6 8.6L4.8 7.1L4.6 5.1L5.3 3.6L6.9 3.2L8.8 3.7L10.3 3.9L11.3 2.8L12.5 1.2Z"/></svg>')}")`;
const fueM3Schrift = () => {
  if (document.getElementById('fue-m3-schrift')) return;
  const st = document.createElement('style'); st.id = 'fue-m3-schrift';
  // Schrift neben der Handy-App, von der Integration unter /todo_app/app ausgeliefert
  const schrift = '/todo_app/app/fonts/roboto-flex.woff2';
  st.textContent = `@font-face{font-family:'Roboto Flex';src:url('${schrift}') format('woff2');font-weight:400 900;font-stretch:100% 125%;font-display:swap}`;
  document.head.appendChild(st);
};
