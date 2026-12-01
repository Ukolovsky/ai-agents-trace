/* Конфиг облака (Р-15). Пустые строки: облако выключено, игра работает только на устройстве.
   Сюда кладут URL проекта и публичный anon-ключ. Секрет service_role сюда не писать. */
window.SZ_CLOUD_CONFIG = {
  url: "https://ppeonloqsnpqhcdxozak.supabase.co",
  anonKey: "sb_publishable_vksz_5VgRHPpqi497ESAyA_LEVpcnmn",
  functions: {
    submitProgress: "submit-progress",
    submitEvents: "submit-events",
    deletePlayer: "delete-player"
  }
};
