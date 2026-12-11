package pe.cibertec.melodicvault.dto;

public record FirmaResponse(
        Integer artistaId,
        Integer numero,
        Integer total,
        Integer meta,
        Boolean canalHabilitado,
        Integer restantesHoy
) {}
