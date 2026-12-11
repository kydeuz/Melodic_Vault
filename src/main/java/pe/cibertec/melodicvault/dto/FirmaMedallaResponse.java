package pe.cibertec.melodicvault.dto;

import java.time.LocalDateTime;

public record FirmaMedallaResponse(
        Integer artistaId,
        String slug,
        String artistaNombre,
        Integer numero,
        LocalDateTime fecha
) {}