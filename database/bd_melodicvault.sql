-- ============================================================
-- Melodic Vault - script de base de datos
-- Datos de prueba: 7 artistas (3 heredados + 4 nuevos para la demo)
-- busca por nombre exacto ('Electrónica', 'Hip hop / Rap').
-- ============================================================
DROP DATABASE IF EXISTS bd_melodicvault;
CREATE DATABASE bd_melodicvault;
USE bd_melodicvault;

-- ============ TABLAS ============

CREATE TABLE usuario (
    id_usuario  INT AUTO_INCREMENT PRIMARY KEY,
    email       VARCHAR(100) NOT NULL UNIQUE,
    password    VARCHAR(100) NOT NULL,
    rol         VARCHAR(20)  NOT NULL,
    ciudad      VARCHAR(30)  NOT NULL
);

CREATE TABLE genero (
    id_genero  INT AUTO_INCREMENT PRIMARY KEY,
    nombre     VARCHAR(40) NOT NULL UNIQUE
);

CREATE TABLE artista (
    id_artista        INT AUTO_INCREMENT PRIMARY KEY,
    slug              VARCHAR(30)  NOT NULL UNIQUE,
    nombre            VARCHAR(80)  NOT NULL,
    id_genero         INT          NOT NULL,
    firmas            INT          NOT NULL DEFAULT 0,
    canal_habilitado  BOOLEAN      NOT NULL DEFAULT FALSE,
    clip_url          VARCHAR(255),
    clip_titulo       VARCHAR(100),
    clip_inicio_seg   INT          NOT NULL DEFAULT 0,
    spotify_url       VARCHAR(255),
    youtube_url       VARCHAR(255),
    instagram_url     VARCHAR(255),
    tiktok_url        VARCHAR(255),
    version           INT          NOT NULL DEFAULT 0,   -- @Version
    id_usuario        INT          UNIQUE,               -- dueno del perfil (opcional)
    CONSTRAINT fk_artista_genero  FOREIGN KEY (id_genero)  REFERENCES genero(id_genero),
    CONSTRAINT fk_artista_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
        ON DELETE SET NULL
);

CREATE TABLE sala (
    id_sala     INT AUTO_INCREMENT PRIMARY KEY,
    tipo        VARCHAR(10)  NOT NULL,                       -- GIRA o LIVE
    titulo      VARCHAR(100) NOT NULL,
    fecha       DATETIME     NOT NULL,                       -- futura (lo valida el servicio)
    lugar       VARCHAR(120) NOT NULL DEFAULT 'Por confirmar', -- GIRA: sitio; LIVE: enlace de la videollamada
    id_artista  INT          NOT NULL,
    CONSTRAINT fk_sala_artista FOREIGN KEY (id_artista) REFERENCES artista(id_artista)
        ON DELETE CASCADE
);

CREATE TABLE album (
    id_album     INT AUTO_INCREMENT PRIMARY KEY,
    titulo       VARCHAR(100) NOT NULL,
    anio         INT          NOT NULL,
    id_artista   INT          NOT NULL,
    CONSTRAINT fk_album_artista FOREIGN KEY (id_artista) REFERENCES artista(id_artista)
        ON DELETE CASCADE
);

CREATE TABLE cancion (
    id_cancion         INT AUTO_INCREMENT PRIMARY KEY,
    titulo             VARCHAR(100) NOT NULL,
    numero_pista       INT          NOT NULL,
    id_album           INT          NOT NULL,
    CONSTRAINT fk_cancion_album FOREIGN KEY (id_album) REFERENCES album(id_album)
        ON DELETE CASCADE,
    CONSTRAINT uq_cancion_album_pista UNIQUE (id_album, numero_pista)
);

CREATE TABLE firma (
    id_firma    INT AUTO_INCREMENT PRIMARY KEY,
    id_usuario  INT         NOT NULL,
    id_artista  INT         NOT NULL,
    numero      INT         NOT NULL,      -- el puesto de la firma = la medalla
    ciudad      VARCHAR(30) NOT NULL,      -- ciudad del usuario al firmar
    fecha       DATETIME    NOT NULL,      -- sirve para contar el tope diario
    CONSTRAINT fk_firma_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
        ON DELETE CASCADE,
    CONSTRAINT fk_firma_artista FOREIGN KEY (id_artista) REFERENCES artista(id_artista)
        ON DELETE CASCADE,
    CONSTRAINT uq_firma_usuario_artista UNIQUE (id_usuario, id_artista),
    INDEX idx_firma_artista_ciudad (id_artista, ciudad)   -- "donde esta tu gente"
);

-- ============ DATOS ============
-- ORDEN OBLIGATORIO: genero -> artista -> album -> cancion
-- (cada fila usa una sub-consulta para sacar el id del padre).
-- Los 3 heredados siguen primero, asi sus ids (1, 2, 3) no cambian.

-- Catalogo inicial de generos
INSERT INTO genero (nombre) VALUES
('Indie folk'), ('Rock'), ('Pop'), ('Cumbia'), ('Hip hop / Rap'), ('Urbano'),
('Electrónica'), ('Jazz'), ('Fusión'), ('Folklore'), ('Otro');

-- Artistas heredados de las bandas (ids 1 a 3)
INSERT INTO artista (slug, nombre, id_genero)
VALUES
('dokken',  'Dokken',  (SELECT id_genero FROM genero WHERE nombre = 'Rock')),
('europe',  'Europe',  (SELECT id_genero FROM genero WHERE nombre = 'Rock')),
('journey', 'Journey', (SELECT id_genero FROM genero WHERE nombre = 'Rock'));

-- Artistas nuevos para la demo (ids 4 a 7). Ficticios; sin clip (el clip es Sprint 2)
-- y con firmas = 0 (la barra del feed debe mostrar 0 / 50).
INSERT INTO artista (slug, nombre, id_genero)
VALUES
('orquesta-maracuya', 'Orquesta Maracuyá', (SELECT id_genero FROM genero WHERE nombre = 'Cumbia')),
('kuntur-mc',         'Kuntur MC',         (SELECT id_genero FROM genero WHERE nombre = 'Hip hop / Rap')),
('ayllu-sur',         'Ayllu Sur',         (SELECT id_genero FROM genero WHERE nombre = 'Folklore')),
('neon-pacifico',     'Neón Pacífico',     (SELECT id_genero FROM genero WHERE nombre = 'Electrónica'));

-- Albumes heredados (ids 1 a 4)
INSERT INTO album (titulo, anio, id_artista)
VALUES
('Tooth And Nail',      1984, (SELECT id_artista FROM artista WHERE slug = 'dokken')),
('Back for Attack',     1987, (SELECT id_artista FROM artista WHERE slug = 'dokken')),
('The Final Countdown', 1986, (SELECT id_artista FROM artista WHERE slug = 'europe')),
('Escape',              1981, (SELECT id_artista FROM artista WHERE slug = 'journey'));

-- Albumes nuevos. OJO: el titulo del album debe ser unico en toda la tabla,
-- porque las canciones lo buscan por titulo.
INSERT INTO album (titulo, anio, id_artista)
VALUES
('Quincena y Verbena', 2024, (SELECT id_artista FROM artista WHERE slug = 'orquesta-maracuya')),
('Barrio y Cielo',     2024, (SELECT id_artista FROM artista WHERE slug = 'kuntur-mc')),
('Primer Verso',       2022, (SELECT id_artista FROM artista WHERE slug = 'kuntur-mc')),
('Raíces del Ande',    2023, (SELECT id_artista FROM artista WHERE slug = 'ayllu-sur')),
('Marea Digital',      2025, (SELECT id_artista FROM artista WHERE slug = 'neon-pacifico'));

INSERT INTO usuario (email, password, rol, ciudad) VALUES
('admin@melodicvault.com', '$2b$10$aGsUNkvtNDwhTgm29zPs8eqWjD9I8rYghRx0p4ntzot/T.iCesOAq', 'ADMIN', 'Lima'),
-- clave del admin : admin123
('fan@melodicvault.com',   '$2b$10$DQuGrGBMFRwENahhD4sQ.uEe4hfvlGi/RHImkPataPw.MNhm6iFBm', 'FAN',   'Lima');
-- clave del fan : lector123

-- Canciones heredadas (ids 1 a 3). El 409 de "pista repetida" se prueba con estas.
INSERT INTO cancion (titulo, numero_pista, id_album) VALUES
('Into The Fire',       1, (SELECT id_album FROM album WHERE titulo = 'Tooth And Nail')),
('Just Got Lucky',      2, (SELECT id_album FROM album WHERE titulo = 'Tooth And Nail')),
('The Final Countdown', 1, (SELECT id_album FROM album WHERE titulo = 'The Final Countdown'));

-- Canciones nuevas. numero_pista no se repite dentro del mismo album (UNIQUE).
INSERT INTO cancion (titulo, numero_pista, id_album) VALUES
-- Orquesta Maracuyá · Quincena y Verbena
('Sábado de Quincena',      1, (SELECT id_album FROM album WHERE titulo = 'Quincena y Verbena')),
('Mi Amor de Mercado',      2, (SELECT id_album FROM album WHERE titulo = 'Quincena y Verbena')),
('Verbena en el Malecón',   3, (SELECT id_album FROM album WHERE titulo = 'Quincena y Verbena')),
('Baila Conmigo, Chiquilla',4, (SELECT id_album FROM album WHERE titulo = 'Quincena y Verbena')),
-- Kuntur MC · Barrio y Cielo
('Tinta en la Pared',       1, (SELECT id_album FROM album WHERE titulo = 'Barrio y Cielo')),
('Micrófono Abierto',       2, (SELECT id_album FROM album WHERE titulo = 'Barrio y Cielo')),
('Desde el Cerro',          3, (SELECT id_album FROM album WHERE titulo = 'Barrio y Cielo')),
('Voces del Puerto',        4, (SELECT id_album FROM album WHERE titulo = 'Barrio y Cielo')),
-- Kuntur MC · Primer Verso
('Primer Verso',            1, (SELECT id_album FROM album WHERE titulo = 'Primer Verso')),
('Cuaderno de Rimas',       2, (SELECT id_album FROM album WHERE titulo = 'Primer Verso')),
('Ensayo en la Azotea',     3, (SELECT id_album FROM album WHERE titulo = 'Primer Verso')),
-- Ayllu Sur · Raíces del Ande
('Amanecer en el Valle',    1, (SELECT id_album FROM album WHERE titulo = 'Raíces del Ande')),
('Huayno de la Lluvia',     2, (SELECT id_album FROM album WHERE titulo = 'Raíces del Ande')),
('Carnaval de Altura',      3, (SELECT id_album FROM album WHERE titulo = 'Raíces del Ande')),
('Canto a la Pachamama',    4, (SELECT id_album FROM album WHERE titulo = 'Raíces del Ande')),
-- Neón Pacífico · Marea Digital
('Luces de Malecón',        1, (SELECT id_album FROM album WHERE titulo = 'Marea Digital')),
('Pulso Nocturno',          2, (SELECT id_album FROM album WHERE titulo = 'Marea Digital')),
('Amanecer Sintético',      3, (SELECT id_album FROM album WHERE titulo = 'Marea Digital')),
('Marea Digital',           4, (SELECT id_album FROM album WHERE titulo = 'Marea Digital'));

-- ------------------------------------------------------------

-- ------------------------------------------------------------
INSERT INTO cancion (titulo, numero_pista, id_album) VALUES
('Tooth And Nail',          3, (SELECT id_album FROM album WHERE titulo = 'Tooth And Nail')),
('Alone Again',             4, (SELECT id_album FROM album WHERE titulo = 'Tooth And Nail')),
('Don''t Close Your Eyes',  5, (SELECT id_album FROM album WHERE titulo = 'Tooth And Nail')),
('Kiss Of Death',           1, (SELECT id_album FROM album WHERE titulo = 'Back for Attack')),
('Burning Like A Flame',    2, (SELECT id_album FROM album WHERE titulo = 'Back for Attack')),
('Heaven Sent',             3, (SELECT id_album FROM album WHERE titulo = 'Back for Attack')),
('Rock The Night',          2, (SELECT id_album FROM album WHERE titulo = 'The Final Countdown')),
('Carrie',                  3, (SELECT id_album FROM album WHERE titulo = 'The Final Countdown')),
('Danger On The Track',     4, (SELECT id_album FROM album WHERE titulo = 'The Final Countdown')),
('Don''t Stop Believin''',  1, (SELECT id_album FROM album WHERE titulo = 'Escape')),
('Stone In Love',           2, (SELECT id_album FROM album WHERE titulo = 'Escape')),
('Who''s Crying Now',       3, (SELECT id_album FROM album WHERE titulo = 'Escape')),
('Keep On Runnin''',        4, (SELECT id_album FROM album WHERE titulo = 'Escape'));

SELECT * FROM genero;
SELECT * FROM artista;
SELECT * FROM album;
SELECT * FROM usuario;
SELECT * FROM cancion;
SELECT * FROM firma;
SELECT * FROM sala;