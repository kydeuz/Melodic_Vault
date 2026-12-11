package pe.cibertec.melodicvault.excepcion;

public class LimiteFirmasException extends RuntimeException {

    private final int restantesHoy;

    public LimiteFirmasException(String mensaje, int restantesHoy) {
        super(mensaje);
        this.restantesHoy = restantesHoy;
    }

    public int getRestantesHoy() {
        return restantesHoy;
    }
}
