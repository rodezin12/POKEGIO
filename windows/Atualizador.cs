// Atualização da janela nativa. Só age na cópia instalada pelo POKEGIO-Setup-x64.exe;
// a pasta extraída do ZIP nunca é alterada.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Reflection;
using System.Security.Cryptography;
using System.Threading;

static class Atualizador
{
    const string Canal="https://raw.githubusercontent.com/rodezin12/POKEGIO/native-channel/native.properties";
    const string Releases="https://github.com/rodezin12/POKEGIO/releases/download/native-v";
    const string Arquivo="POKEGIO-Setup-x64.exe";
    static readonly string Pasta=Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"POKEGIO","update");
    static volatile string pronto;
    static string esperado;

    internal static void Iniciar(string dir)
    {
        if(!File.Exists(Path.Combine(dir,"instalado.txt")))return;
        new Thread(()=>{
            // Sem rede ou sem canal publicado, o guia continua como está.
            try{Baixar();}catch(Exception e){Debug.WriteLine("Atualizador: "+e.Message);}
        }){IsBackground=true}.Start();
    }

    // Chamado depois que a janela do guia fechou, para não interromper a partida.
    internal static void Instalar()
    {
        string arquivo=pronto;
        if(arquivo==null)return;
        try{
            if(Hash(arquivo)!=esperado)return;
            Process.Start(new ProcessStartInfo(arquivo,"/S"){UseShellExecute=false,WorkingDirectory=Pasta});
        }catch(Exception e){Debug.WriteLine("Atualizador: "+e.Message);}
    }

    static void Baixar()
    {
        ServicePointManager.SecurityProtocol|=SecurityProtocolType.Tls12;
        var dados=new Dictionary<string,string>();
        var texto=System.Text.Encoding.UTF8.GetString(Obter(Canal,8192));
        foreach(var linha in texto.Split('\n')){
            int i=linha.IndexOf('=');
            if(i>0)dados[linha.Substring(0,i).Trim()]=linha.Substring(i+1).Trim();
        }
        string protocolo,versao,hash,tamanho;
        if(!dados.TryGetValue("protocol",out protocolo) || protocolo!="1" ||
           !dados.TryGetValue("version",out versao) || !dados.TryGetValue("setup.sha256",out hash) ||
           !dados.TryGetValue("setup.size",out tamanho))return;
        var nova=new Version(versao);
        var atual=Assembly.GetExecutingAssembly().GetName().Version;
        if(nova.Build<0 || nova<=new Version(atual.Major,atual.Minor,atual.Build))return;
        int bytes=int.Parse(tamanho);
        if(bytes<=0 || bytes>60000000)return;

        Directory.CreateDirectory(Pasta);
        string destino=Path.Combine(Pasta,"POKEGIO-Setup-"+nova.ToString(3)+".exe");
        if(!File.Exists(destino) || Hash(destino)!=hash){
            byte[] conteudo=Obter(Releases+nova.ToString(3)+"/"+Arquivo,bytes);
            if(conteudo.Length!=bytes)throw new IOException("Tamanho inesperado");
            string parte=destino+".parte";
            File.WriteAllBytes(parte,conteudo);
            if(Hash(parte)!=hash){File.Delete(parte);throw new IOException("Arquivo recusado");}
            if(File.Exists(destino))File.Delete(destino);
            File.Move(parte,destino);
        }
        esperado=hash;
        pronto=destino;
    }

    static byte[] Obter(string url,int limite)
    {
        var pedido=(HttpWebRequest)WebRequest.Create(url);
        pedido.UserAgent="POKEGIO";
        pedido.Timeout=20000;
        pedido.ReadWriteTimeout=30000;
        using(var resposta=pedido.GetResponse())
        using(var entrada=resposta.GetResponseStream())
        using(var saida=new MemoryStream()){
            if(resposta.ResponseUri.Scheme!="https")throw new IOException("Conexão sem HTTPS");
            var bloco=new byte[65536];
            int n;
            while((n=entrada.Read(bloco,0,bloco.Length))>0){
                if(saida.Length+n>limite)throw new IOException("Arquivo grande demais");
                saida.Write(bloco,0,n);
            }
            return saida.ToArray();
        }
    }

    static string Hash(string arquivo)
    {
        using(var sha=SHA256.Create())
        using(var f=File.OpenRead(arquivo))
            return BitConverter.ToString(sha.ComputeHash(f)).Replace("-","").ToLowerInvariant();
    }
}
