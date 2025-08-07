const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

// Usando 'LocalAuth' para salvar a sessão e não precisar escanear o QR Code toda vez
const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: { headless: true, args: ["--no-sandbox"] },
});

console.log('Iniciando o cliente...');

// Evento disparado quando o QR Code é gerado
client.on('qr', (qr) => {
    console.log('QR Code recebido, escaneie com seu celular:');
    // Gera o QR Code para ser exibido no terminal
    qrcode.generate(qr, { small: true });
});

// Evento disparado quando o cliente está autenticado e pronto para uso
client.on('ready', () => {
    console.log('Cliente está pronto e conectado!');
});

// Evento principal: disparado toda vez que uma nova mensagem é recebida
client.on('message_create', async (message) => {
    console.log(`Mensagem recebida de ${message.from}: ${message.body}`);

    // --- Integração com a IA (Conceitual) ---
    // Aqui você processaria o 'message.body' com sua IA
    // const respostaIA = await minhaFuncaoDeIA(message.body);

    // Exemplo de uma resposta simples baseada em um comando
    if (message.body.toLowerCase() === '!ping') {
        // Responde na mesma conversa de onde a mensagem veio
        await client.sendMessage(message.from, 'pong');
        console.log('Resposta "pong" enviada.');
    }
});

client.initialize();