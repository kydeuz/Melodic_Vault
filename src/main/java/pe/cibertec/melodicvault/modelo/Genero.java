package pe.cibertec.melodicvault.modelo;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "genero")
public class Genero {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_genero")
    private Integer idGenero;

    @NotBlank(message = "El nombre del género es obligatorio")
    @Size(max = 40, message = "El nombre del género no puede tener más de 40 caracteres")
    @Column(name = "nombre", length = 40, nullable = false, unique = true)
    private String nombre;
}