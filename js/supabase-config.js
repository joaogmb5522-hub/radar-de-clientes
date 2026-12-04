// Configuração do Supabase (Project Settings > API, ou o botão "Connect" do projeto).
// A chave "anon"/"publishable" é pública por natureza: quem protege os dados é a RLS
// (supabase/schema.sql), que só deixa cada usuário logado ler e gravar os próprios dados.
// NUNCA coloque aqui a chave "service_role"/"secret".
// Com url vazia, o sistema abre em MODO DEMONSTRAÇÃO e salva tudo só neste navegador.
export const supabaseConfig = {
  url: "https://tcnaoaxzroabybfbcgxs.supabase.co",
  anonKey: "sb_publishable_yaHa26C46TgGsiiR4rUwDQ_lpHeT5Hh"
};
