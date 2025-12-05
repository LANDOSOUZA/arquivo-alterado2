console.log("🚀 Iniciando conexão OPC UA...");

const {
  OPCUAClient,
  MessageSecurityMode,
  SecurityPolicy
} = require("node-opcua");

const nodes = require("./backend/clp/config/opcuaNodes"); // importa seus NodeIds

const endpointUrl = "opc.tcp://192.168.0.1:4840"; // IP do CLP simulado

(async () => {
  try {
    const client = OPCUAClient.create({
      securityMode: MessageSecurityMode.None,
      securityPolicy: SecurityPolicy.None,
      endpointMustExist: false
    });

    await client.connect(endpointUrl);
    console.log("✅ Conectado ao CLP OPC UA!");

    const session = await client.createSession();
    console.log("🟢 Sessão criada com sucesso.");

    // Lê várias variáveis em paralelo
    const [
      geral,
      accSinc,
      opAtual,
      falhaAtiva,
      falhaAtivaCod,
      estoqueProd,
      mesProd,
      mesFalt,
      mesPcsBoas,
      mesPcsRuins,
      mesTempInicio,
      mesTempFim
    ] = await Promise.all([
      session.readVariableValue(nodes.status.geral),
      session.readVariableValue(nodes.status.accSinc),
      session.readVariableValue(nodes.status.opAtual),
      session.readVariableValue(nodes.status.falhaAtiva),
      session.readVariableValue(nodes.status.falhaAtivaCod),
      session.readVariableValue(nodes.status.estoqueProd),
      session.readVariableValue(nodes.status.mesProd),
      session.readVariableValue(nodes.status.mesFalt),
      session.readVariableValue(nodes.status.mesPcsBoas),
      session.readVariableValue(nodes.status.mesPcsRuins),
      session.readVariableValue(nodes.status.mesTempInicio),
      session.readVariableValue(nodes.status.mesTempFim)
    ]);

    // Exibe os resultados
    console.log("📊 Status geral:", geral.value.value);
    console.log("📊 AccSinc:", accSinc.value.value);
    console.log("📊 OP atual:", opAtual.value.value);
    console.log("📊 Falha ativa:", falhaAtiva.value.value);
    console.log("📊 Código da falha:", falhaAtivaCod.value.value);
    console.log("📊 Estoque:", estoqueProd.value.value);
    console.log("📊 Produção mês:", mesProd.value.value);
    console.log("📊 Faltas mês:", mesFalt.value.value);
    console.log("📊 Peças boas:", mesPcsBoas.value.value);
    console.log("📊 Peças ruins:", mesPcsRuins.value.value);
    console.log("📊 Temp início:", mesTempInicio.value.value);
    console.log("📊 Temp fim:", mesTempFim.value.value);

    await session.close();
    await client.disconnect();
    console.log("🔒 Sessão encerrada e cliente desconectado.");
  } catch (err) {
    console.error("❌ Erro ao conectar:", err.message);
  }
})();
