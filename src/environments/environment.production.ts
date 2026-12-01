export const environment = {
  // Los reemplaza el Dockerfile con los argumentos API_URL y DEMO.
  // No poner secretos acá: esto viaja al navegador.
  API_URL: '__API_URL__',
  DEMO: '__DEMO__'
};
