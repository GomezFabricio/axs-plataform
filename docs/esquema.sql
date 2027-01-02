-- ============================================================
-- esquema.sql: Plataforma Axs (PostgreSQL)
-- Modelo de referencia. Con Payload estas tablas se generan
-- desde la config; esto documenta la forma esperada.
-- Convenciones: snake_case en español, sin tildes ni ñ.
-- ============================================================


-- CLIENTAS (tenants)
create table clientas (
  id            uuid primary key default gen_random_uuid(),
  nombre        text not null,
  slug          text unique not null,
  dominio       text unique,
  esta_activa   boolean not null default true,
  creada_en     timestamptz not null default now()
);


-- USUARIOS (logins): super_admin + tenant_editor
create table usuarios (
  id               uuid primary key default gen_random_uuid(),
  email            text unique not null,
  contrasena_hash  text not null,
  rol              text not null,                 -- 'super_admin' | 'tenant_editor'
  clienta_id       uuid references clientas(id) on delete cascade,  -- null para super_admin
  creado_en        timestamptz not null default now()
);


-- TIPOS_SECCION: biblioteca compartida (define los campos de cada tipo)
create table tipos_seccion (
  id          uuid primary key default gen_random_uuid(),
  clave       text unique not null,              -- 'sobre_mi', 'servicios', ...
  nombre      text not null,
  esquema     jsonb not null,                    -- define los campos editables (el contrato)
  creado_en   timestamptz not null default now()
);
-- Ejemplo de esquema para 'sobre_mi':
-- { "campos": [
--     { "clave": "titulo",      "tipo": "texto" },
--     { "clave": "copete",      "tipo": "texto" },
--     { "clave": "descripcion", "tipo": "texto_largo" },
--     { "clave": "imagen",      "tipo": "medio" }
-- ]}


-- SECCIONES: instancias por clienta (composicion + contenido)
create table secciones (
  id               uuid primary key default gen_random_uuid(),
  clienta_id       uuid not null references clientas(id) on delete cascade,
  tipo_seccion_id  uuid not null references tipos_seccion(id),
  orden            integer not null,
  datos            jsonb not null default '{}',  -- contenido segun el esquema del tipo
  esta_publicada   boolean not null default true,
  actualizada_en   timestamptz not null default now(),
  unique (clienta_id, orden)
);
-- Ejemplo de datos (instancia 'sobre_mi' de Sabrina):
-- { "titulo": "Hola, soy Sabrina",
--   "copete": "Creadora de comunidad",
--   "descripcion": "Empece creando contenido...",
--   "imagen": "medios/uuid" }


-- MEDIOS: archivos/fotos por clienta
create table medios (
  id                 uuid primary key default gen_random_uuid(),
  clienta_id         uuid not null references clientas(id) on delete cascade,
  url                text not null,
  tipo               text,                        -- image/png, image/jpeg...
  texto_alternativo  text,
  creado_en          timestamptz not null default now()
);


-- ============================================================
-- SUSCRIPCIONES Y COBROS (proyecto 5)
-- Reemplazan a las tablas `suscripciones`, `mantenimientos` y `pagos` del
-- modelo original, que se quitaron: una suscripcion de cuota fija con un
-- estado de tres valores no alcanzaba para la secuencia de impago, y los
-- pagos a mano (`pagos`) pasan a ser cobros con su medio (`cobros.medio`).
-- Las dos del modelo viejo (`mantenimientos`, `pagos`) no tenian filas.
--
-- Estas tablas estan escritas con la forma real de la base: los id son
-- enteros (serial) que genera Payload, y las claves foraneas apuntan a
-- ellos. Las de arriba (clientas, usuarios...) siguen en su forma de
-- referencia original, con uuid. Los montos son pesos enteros (D23).
-- Detalle y razones: docs/auditoria/cambios/2027-01-feat-suscripciones-y-cobros/
-- ============================================================

-- LISTAS DE PRECIOS: una fila por lista con fecha. Una lista que ya empezo
-- o ya se aviso no se cambia (D31, D51). Los extras son cinco bloques fijos
-- (seccion_adicional, seccion_nueva, carga_de_contenido, dominio,
-- producto_de_lujo) con la misma forma: nombre, descripcion, monto y `desde`.
create table listas_de_precios (
  id                       serial primary key,
  vigente_desde            timestamptz not null,
  primer_aviso_en          timestamptz,          -- cuando se aviso a las suscriptas
  generico_nombre          varchar not null,
  generico_descripcion     varchar not null,
  generico_mensual         numeric not null,
  a_medida_nombre          varchar not null,
  a_medida_descripcion     varchar not null,
  a_medida_mensual         numeric not null,
  a_medida_diseno          numeric not null,
  a_medida_cuotas_del_diseno numeric not null,
  descuento_anual          numeric not null,     -- porcentaje
  extras_seccion_adicional_monto numeric not null,   -- y nombre, descripcion y desde, por cada extra
  creada_en                timestamptz not null default now()
);

-- CUPONES: un codigo por suscripcion, despues del descuento anual (D8, D9).
create table cupones (
  id                   serial primary key,
  codigo               varchar not null,         -- de 6 a 20 letras o numeros
  tipo                 text not null,            -- porcentaje | monto
  valor                numeric not null,
  duracion             text not null,            -- unPeriodo | periodos | siempre
  cantidad_de_periodos numeric,
  vence_el             timestamptz,
  usos_maximos         numeric,
  activo               boolean default true,
  creado_en            timestamptz not null default now()
);
-- Los planes y las periodicidades a los que vale van en cupones_planes y
-- cupones_periodicidades (una fila por valor).

-- SUSCRIPCIONES: a lo sumo una viva por cliente (indice unico parcial). El
-- estado guardado solo cambia en `cobros:avanzar`; el que manda para el
-- sitio es el calculado con el reloj (`servicioDisponible`, D33).
create table suscripciones (
  id                  serial primary key,
  clienta_id          integer not null references clientas(id),
  plan                text not null,             -- generico | aMedida
  periodicidad        text not null,             -- mensual | anual
  medio               text not null,             -- automatico | transferencia | cortesia
  estado              text not null default 'pendiente',
                      -- pendiente | activa | enGracia | pausada | vencida | dadaDeBaja | borrada
  monto               numeric not null,          -- lo que paga por periodo, con el cupon
  monto_sin_cupon     numeric not null,
  cupon_id            integer references cupones(id),
  descuento           numeric,
  periodos_con_descuento numeric,
  pagado_hasta        timestamptz,               -- hasta cuando esta pagado el servicio
  inicio_del_servicio timestamptz,               -- a medida: se escribe al publicar
  referencia          varchar not null,          -- al azar, sin datos personales (D30)
  baja_pedida_en      timestamptz,
  motivo_de_baja      varchar,
  terminada_en        timestamptz,               -- ningun pago extiende despues (D40)
  motivo_de_cortesia  varchar,
  se_borra_desde      timestamptz,
  diseno_empezado_en  timestamptz,               -- lo marca una persona de Axs (D87)
  correo_del_pagador  varchar,                   -- dato personal: solo lo lee quien tiene cobros.ver
  url_de_retorno      varchar,
  cambio_pendiente_plan          text,           -- cambio pedido que rige desde el periodo siguiente (D21)
  cambio_pendiente_periodicidad  text,
  cambio_pendiente_pedido_en     timestamptz,
  cambio_pendiente_pedido_por_id integer references usuarios(id),
  actualizada_en      timestamptz not null default now(),
  creada_en           timestamptz not null default now()
);

-- Los debitos pedidos a Mercado Pago, uno solo vigente (D47). Nadie escribe
-- esta lista de otra forma que `cancelarDebitoAnterior` y sus vecinos.
create table suscripciones_debitos (
  _parent_id          integer not null references suscripciones(id) on delete cascade,
  _order              integer not null,
  id                  varchar primary key,
  id_del_debito       varchar,                   -- el de Mercado Pago (puede faltar si se corto el pedido)
  intento             numeric not null,          -- clave de idempotencia: <referencia>-<intento> (DP5)
  estado              text not null,             -- pedido | pendiente | autorizado | pausado | cancelando | cancelado
  vigente             boolean default false,
  url_de_pago         varchar,
  inicio              timestamptz,
  cancelado_en        timestamptz,
  intentos_de_cancelar numeric
);

-- Cada cambio de estado de la suscripcion, con el porque y quien.
create table suscripciones_historial (
  _parent_id          integer not null references suscripciones(id) on delete cascade,
  _order              integer not null,
  id                  varchar primary key,
  en                  timestamptz not null,
  de                  text,
  a                   text not null,
  porque              varchar,
  quien               varchar
);

-- COBROS: el libro de lo cobrado. No se borra ni se reescribe, tampoco por
-- el sistema. Un periodo automatico es un cobro del debito (D48); el cobro
-- unico (diseno, extras) no tiene suscripcion (D80).
create table cobros (
  id                  serial primary key,
  clienta_id          integer not null references clientas(id),
  suscripcion_id      integer references suscripciones(id),
  concepto            text not null,             -- periodo | diseno | mitadDelDiseno | extra
  extra               text,                      -- seccionAdicional | seccionNueva | cargaDeContenido | dominio | productoDeLujo
  monto               numeric not null,
  periodo_desde       timestamptz,
  periodo_hasta       timestamptz,
  medio               text not null,             -- mercadoPago | transferencia
  estado              text not null default 'pendiente',
                      -- pendiente | aprobado | rechazado | reembolsado | contracargo | enDisputa | anulado
  id_del_cobro_del_debito varchar,               -- identifica el periodo automatico
  id_del_debito       varchar,
  id_del_pago         varchar,                   -- el ultimo intento (D48)
  id_del_link         varchar,
  url_de_pago         varchar,
  referencia          varchar not null,
  aprobado_en         timestamptz,               -- se escribe una vez: el periodo se extiende una sola vez
  dias_adelantados    numeric,
  vence_el            timestamptz,
  transferencia_informada_en timestamptz,        -- sostiene la gracia hasta que Axs confirme (D39)
  transferencia_datos_que_informo varchar,
  transferencia_confirmada_por_id integer references usuarios(id) on delete set null,
  transferencia_correo_de_quien_resolvio varchar,    -- copia en texto: la clave foranea se vacia al borrar la persona
  transferencia_confirmada_en timestamptz,
  transferencia_motivo_del_rechazo varchar,
  factura             varchar,                   -- se anota, no se emite (D17)
  actualizado_en      timestamptz not null default now(),
  creado_en           timestamptz not null default now()
);

create table cobros_historial (
  _parent_id          integer not null references cobros(id) on delete cascade,
  _order              integer not null,
  id                  varchar primary key,
  en                  timestamptz not null,
  de                  text,
  a                   text not null,
  fuente              text,
  quien               varchar
);

-- AVISOS DE PAGO: cada aviso de Mercado Pago, guardado antes de contestar y
-- procesado una sola vez (D28). La clave de `id_de_la_peticion` evita la fila repetida.
create table avisos_de_pago (
  id                  serial primary key,
  topico              varchar not null,
  id_del_recurso      varchar,
  id_de_la_peticion   varchar not null,
  recibido_en         timestamptz not null,
  procesado_en        timestamptz,
  estado              text not null default 'recibido',   -- recibido | procesado | ignorado | fallido
  intentos            numeric default 0,
  ultimo_error        varchar,
  cuerpo              jsonb,
  actualizado_en      timestamptz not null default now(),
  creado_en           timestamptz not null default now()
);

-- REVISIONES DE COBROS: la bandeja «Para revisar» de Axs (cobroDuplicado,
-- reembolsoPedido, montoDistinto, pagoSinCobro, contenidoParaBorrar...).
create table revisiones_de_cobros (
  id                  serial primary key,
  tipo                text not null,
                      -- cobroDuplicado | montoDistinto | contracargo | reembolsoPedido | debitoCanceladoPorMercadoPago
                      -- | avisoQueFalla | contenidoParaBorrar | pagoSinCobro | extraPagado | cancelacionQueNoEntra
  clienta_id          integer references clientas(id) on delete set null,
  cobro_id            integer references cobros(id) on delete set null,
  suscripcion_id      integer references suscripciones(id) on delete set null,
  detalle             varchar,
  resuelta_en         timestamptz,
  resuelta_por_id     integer references usuarios(id) on delete set null,
  nota                varchar,
  actualizada_en      timestamptz not null default now(),
  creada_en           timestamptz not null default now()
);

-- AVISOS ENVIADOS: un correo no se manda dos veces (D26). `no_salio` marca el
-- que no tuvo adaptador de correo; se manda una vez cuando lo haya.
create table avisos_enviados (
  id                  serial primary key,
  tipo                varchar not null,
  objeto              varchar not null,
  momento             varchar not null,
  enviado_en          timestamptz,
  no_salio            boolean default false,
  actualizado_en      timestamptz not null default now(),
  creado_en           timestamptz not null default now()
);

-- SUCESOS PENDIENTES: la bandeja de salida de los sucesos de cobro (D53).
-- Entrega al menos una vez: quien los escucha tiene que ser idempotente.
create table sucesos_pendientes (
  id                  serial primary key,
  tipo                varchar not null,
  clienta_id          integer references clientas(id) on delete set null,
  suscripcion_id      integer references suscripciones(id) on delete set null,
  datos               jsonb,
  creado_en           timestamptz not null default now(),
  entregado_en        timestamptz,
  intentos            numeric default 0,
  ultimo_error        varchar
);

-- CAMBIOS DE PARAMETROS: quien cambio que parametro de cobros o que precio, y
-- cuando (D32). Solo lo escribe el sistema; no se edita ni se borra.
create table cambios_de_parametros (
  id                  serial primary key,
  objeto              text not null,             -- parametros | listaDePrecios
  referencia          varchar,
  campo               varchar not null,
  antes               jsonb,
  despues             jsonb,
  autor_id            integer references usuarios(id) on delete set null,
  por_sistema         boolean,
  correo_del_autor    varchar,
  en                  timestamptz not null
);

-- PEDIDOS DE ARREPENTIMIENTO: el boton sin sesion del sitio de Axs (D55, D88).
-- El token del enlace solo se guarda como huella; el codigo del tramite va en claro.
create table pedidos_de_arrepentimiento (
  id                  serial primary key,
  pedido_en           timestamptz not null,
  correo              varchar not null,
  sitio               varchar not null,
  suscripcion_id      integer references suscripciones(id) on delete set null,
  codigo              varchar not null,
  huella_del_token    varchar,
  vence_en            timestamptz,
  usado_en            timestamptz
);

-- Indices unicos que sostienen las reglas de dinero: la referencia de la suscripcion
-- y del cobro, el id del debito, el cobro de cada periodo automatico, el id del pago,
-- el aviso por peticion, y un correo por (tipo, objeto, momento).
create unique index uq_suscripciones_referencia           on suscripciones(referencia);
create unique index uq_suscripciones_debitos_id_del_debito on suscripciones_debitos(id_del_debito);
create unique index uq_cobros_referencia                  on cobros(referencia);
create unique index uq_cobros_id_del_cobro_del_debito     on cobros(id_del_cobro_del_debito);
create unique index uq_cobros_id_del_pago                 on cobros(id_del_pago);
create unique index uq_avisos_de_pago_id_de_la_peticion   on avisos_de_pago(id_de_la_peticion);
create unique index uq_avisos_enviados_tipo_objeto_momento on avisos_enviados(tipo, objeto, momento);

-- Ademas: `clientas.anonimizada_en` (se escribe al borrar el contenido de un
-- cliente, D42, D90) y el grupo `cobros` del global `parametros`: dias de
-- gracia, de conservacion, de aviso, de arrepentimiento, textos y correos.


-- ============================================================
-- ALTA CON VISTA PREVIA (proyecto 6)
-- Misma forma real de la base que las tablas de cobros: id enteros (serial)
-- y claves foraneas a ellos. Detalle y razones:
-- docs/auditoria/cambios/2027-01-feat-alta-con-vista-previa/
-- ============================================================

-- ALTAS: cada alta con vista previa y cada consulta del plan a medida. Es de
-- plataforma (ninguna persona de un cliente la lee). La clave del enlace no se
-- guarda, solo su huella (HMAC); lo mismo la direccion y el desafio de la
-- prueba de trabajo (un desafio vale una vez, por el indice unico). Solo la
-- escribe el sistema; el historial es de solo agregar.
create table altas (
  id                  serial primary key,
  referencia          varchar not null,         -- 24 caracteres base32 (se ve en la vuelta del pago)
  huella_de_la_clave  varchar,                  -- null en las consultas
  huella_del_desafio  varchar,                  -- null en las altas de Axs
  origen              text not null,            -- sola | axs
  plan                text not null,            -- generico | aMedida
  estado              text not null default 'vistaPrevia',
                      -- vistaPrevia | pagando | pagada | vencida | descartada | consulta | contactada
  rubro               text,                     -- marcaPersonal | perfumes
  rubro_libre         varchar,                  -- el rubro de una consulta a medida
  nombre              varchar,
  marca               varchar,
  prefiere_oscuro     boolean,
  correo              varchar,
  whatsapp            varchar,                  -- solo en las consultas y en las altas de Axs
  mensaje             varchar,
  clienta_id          integer references clientas(id) on delete set null,
  sitio_id            integer references sitios(id) on delete set null,
  suscripcion_id      integer references suscripciones(id) on delete set null,
  vence_el            timestamptz,              -- las de Axs no vencen
  condiciones_aceptadas_en timestamptz,
  condiciones_version varchar,
  accesos_envio       text,                     -- pendiente | enviado | fallido | correoEnUso
  accesos_entregados_en timestamptz,            -- la hora del ultimo intento
  accesos_persona_id  integer references usuarios(id) on delete set null,
  accesos_intentos    numeric,
  huella_de_la_direccion varchar,               -- solo para el limite diario por direccion
  reabierta_en        timestamptz,
  intentos_de_pago    numeric default 0,
  transferencia_rechazada_avisada_en timestamptz,
  transferencia_rechazada_cobro_id integer references cobros(id) on delete set null,
  creada_por_id       integer references usuarios(id) on delete set null,
  saltada_porque      text,                     -- pagoEnCurso | transferenciaInformada | tocadaPorAxs
  venciendo_desde     timestamptz,
  updated_at          timestamptz not null default now(),
  created_at          timestamptz not null default now()
);

-- Los colores que marco la persona (hasta tres de nueve) van en altas_colores,
-- una fila por valor.
create table altas_colores (
  "order"             integer not null,
  parent_id           integer not null references altas(id) on delete cascade,
  value               text,                     -- rosa | rojo | naranja | amarillo | verde | celeste | azul | violeta | gris
  id                  serial primary key
);

-- El historial de solo agregar: cada cambio de estado o accion de Axs, con
-- quien lo hizo (`persona del panel (<id>)`, sin nombre ni correo).
create table altas_historial (
  _order              integer not null,
  _parent_id          integer not null references altas(id) on delete cascade,
  id                  varchar primary key,
  en                  timestamptz not null,
  de                  text,
  a                   text not null,
  porque              varchar,
  quien               varchar
);

create unique index uq_altas_referencia          on altas(referencia);
create unique index uq_altas_huella_de_la_clave  on altas(huella_de_la_clave);
create unique index uq_altas_huella_del_desafio  on altas(huella_del_desafio);
create index idx_altas_estado                    on altas(estado);
create index idx_altas_vence_el                  on altas(vence_el);
-- El limite diario por direccion cuenta por (huella de la direccion, fecha).
create index idx_altas_direccion_creada          on altas(huella_de_la_direccion, created_at);

-- Ademas: `clientas.en_alta` (boolean, por omision falso): lo fija solo el
-- sistema desde que `crearAlta` crea el cliente hasta que se entregan los
-- accesos; un cliente en alta no sale en las listas de cobros del panel.
-- El grupo `altas` del global `parametros` (alta sola abierta, rubros
-- abiertos, plazos, limites diarios, condiciones y siete correos) y la accion
-- `correoDePersona` de `cambios_de_acceso` (el cambio del correo de una
-- persona despues de entregarle los accesos).

-- INDICES para consultas por clienta
create index idx_secciones_clienta      on secciones(clienta_id);
create index idx_medios_clienta         on medios(clienta_id);
create index idx_usuarios_clienta       on usuarios(clienta_id);
create index idx_suscripciones_clienta on suscripciones(clienta_id);
create index idx_cobros_clienta         on cobros(clienta_id);
create index idx_cobros_suscripcion     on cobros(suscripcion_id);
-- Una sola suscripcion viva por cliente (las terminadas no cuentan).
create unique index uq_suscripciones_viva on suscripciones(clienta_id) where estado not in ('dadaDeBaja', 'borrada');

-- Opcional (aislamiento fuerte): Row-Level Security por clienta_id,
-- para que a nivel base una clienta nunca pueda leer datos de otra.
