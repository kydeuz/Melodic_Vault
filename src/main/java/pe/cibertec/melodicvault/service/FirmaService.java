package pe.cibertec.melodicvault.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import pe.cibertec.melodicvault.dto.FirmaResponse;
import pe.cibertec.melodicvault.dto.FirmaMedallaResponse;
import pe.cibertec.melodicvault.excepcion.ConflictoException;
import pe.cibertec.melodicvault.excepcion.CredencialesInvalidasException;
import pe.cibertec.melodicvault.excepcion.LimiteFirmasException;
import pe.cibertec.melodicvault.excepcion.RecursoNoEncontradoException;
import pe.cibertec.melodicvault.interfaces.IFirma;
import pe.cibertec.melodicvault.interfaces.IArtista;
import pe.cibertec.melodicvault.interfaces.IUsuario;
import pe.cibertec.melodicvault.interfacesService.IFirmaService;
import pe.cibertec.melodicvault.modelo.Artista;
import pe.cibertec.melodicvault.modelo.Firma;
import pe.cibertec.melodicvault.modelo.Usuario;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

@Service
public class FirmaService implements IFirmaService {

    private final IFirma firmaRepo;
    private final IArtista artistaRepo;
    private final IUsuario usuarioRepo;
    private final SalaService salaService;
    private final int meta;
    private final int topeDiario;

    public FirmaService(IFirma firmaRepo,
                        IArtista artistaRepo,
                        IUsuario usuarioRepo,
                        SalaService salaService,
                        @Value("${melodicvault.firmas.meta}") int meta,
                        @Value("${melodicvault.firmas.tope-diario}") int topeDiario) {
        this.firmaRepo = firmaRepo;
        this.artistaRepo = artistaRepo;
        this.usuarioRepo = usuarioRepo;
        this.salaService = salaService;
        this.meta = meta;
        this.topeDiario = topeDiario;
    }

    @Override
    @Transactional
    public FirmaResponse firmar(Integer idArtista, String email) {

        ZoneId zona = ZoneId.of("America/Lima");

        Usuario usuario = usuarioRepo.findByEmail(email)
                .orElseThrow(() -> new CredencialesInvalidasException(
                        "Sesión inválida o vencida. Entra de nuevo."));

        Artista artista = artistaRepo.buscarPorIdConBloqueo(idArtista)
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "Artista no encontrado"));

        if (firmaRepo.existsByUsuarioIdUsuarioAndArtistaIdArtista(
                usuario.getIdUsuario(), idArtista)) {
            throw new ConflictoException("Ya firmaste por este artista");
        }

        if (artista.getFirmas() >= meta) {
            throw new ConflictoException(
                    "Este artista ya llegó a la meta de firmas");
        }

        LocalDate hoy = LocalDate.now(zona);
        LocalDateTime inicioDia = hoy.atStartOfDay();
        LocalDateTime finDia = hoy.plusDays(1).atStartOfDay().minusNanos(1);

        long firmasHoy = firmaRepo.countByUsuarioIdUsuarioAndFechaBetween(
                usuario.getIdUsuario(), inicioDia, finDia);

        if (firmasHoy >= topeDiario) {
            throw new LimiteFirmasException(
                    "Hoy ya usaste tus " + topeDiario + " firmas. Vuelve mañana.",
                    0);
        }

        int restantesHoy = topeDiario - (int) firmasHoy - 1;

        int numero = artista.getFirmas() + 1;

        Firma firma = new Firma();
        firma.setUsuario(usuario);
        firma.setArtista(artista);
        firma.setNumero(numero);
        firma.setCiudad(usuario.getCiudad());
        firma.setFecha(LocalDateTime.now(zona));
        firmaRepo.save(firma);

        artista.setFirmas(numero);

        if (numero >= meta) {
            artista.setCanalHabilitado(true);
        }

        artistaRepo.save(artista);

        if (numero >= meta) {
            salaService.crearLiveInicial(artista);
        }

        return new FirmaResponse(
                idArtista,
                numero,
                numero,
                meta,
                artista.getCanalHabilitado(),
                restantesHoy);
    }

    @Override
    @Transactional(readOnly = true)
    public List<FirmaMedallaResponse> misFirmas(String email) {

        Usuario usuario = usuarioRepo.findByEmail(email)
                .orElseThrow(() -> new CredencialesInvalidasException(
                        "Sesion invalida o vencida. Entra de nuevo."));

        return firmaRepo.findByUsuarioIdUsuarioOrderByFechaAsc(
                        usuario.getIdUsuario())
                .stream()
                .map(firma -> new FirmaMedallaResponse(
                        firma.getArtista().getIdArtista(),
                        firma.getArtista().getSlug(),
                        firma.getArtista().getNombre(),
                        firma.getNumero(),
                        firma.getFecha()))
                .toList();
    }
}
