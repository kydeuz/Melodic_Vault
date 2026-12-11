package pe.cibertec.melodicvault.controller;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import pe.cibertec.melodicvault.dto.FirmaMedallaResponse;
import pe.cibertec.melodicvault.interfacesService.IFirmaService;
import pe.cibertec.melodicvault.modelo.Usuario;
import pe.cibertec.melodicvault.service.PermisosArtista;

import java.util.List;

@RestController
@RequestMapping("/api/firmas")
public class FirmaController {

    private final IFirmaService firmaService;
    private final PermisosArtista permisos;

    public FirmaController(IFirmaService firmaService, PermisosArtista permisos) {
        this.firmaService = firmaService;
        this.permisos = permisos;
    }

    @GetMapping("/mias")
    public List<FirmaMedallaResponse> misFirmas(Authentication auth) {
        Usuario usuario = permisos.usuarioActual(auth);
        return firmaService.misFirmas(usuario.getEmail());
    }
}