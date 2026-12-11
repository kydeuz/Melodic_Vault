package pe.cibertec.melodicvault.interfacesService;

import pe.cibertec.melodicvault.dto.FirmaResponse;
import pe.cibertec.melodicvault.dto.FirmaMedallaResponse;


import java.util.List;

public interface IFirmaService {
    FirmaResponse firmar(Integer idArtista, String email);
    List<FirmaMedallaResponse> misFirmas(String email);
}
