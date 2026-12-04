import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FotosService } from '../../services/fotos-service';
import { AuthService } from '../../services/auth-service';
import { Foto } from '../../models/foto';

@Component({
  selector: 'app-galeria',
  imports: [FormsModule],
  templateUrl: './galeria.html',
})
export class Galeria implements OnInit {
  private fotosService = inject(FotosService);
  protected auth = inject(AuthService);

  protected fotos = signal<Foto[]>([]);
  protected total = signal(0);
  protected cargando = signal(true);
  protected busqueda = signal('');
  
  protected paginaActual = signal(1);
  protected limite = 12;

  ngOnInit() {
    this.cargar();
  }

  cargar() {
    this.cargando.set(true);
    this.fotosService.listar({ 
      q: this.busqueda(), 
      page: this.paginaActual(),
      limit: this.limite 
    }).subscribe({
      next: (pagina) => {
        this.fotos.set(pagina.data);
        this.total.set(pagina.total);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false)
    });
  }

  buscar() {
    this.paginaActual.set(1);
    this.cargar();
  }

  siguiente() {
    if (this.paginaActual() * this.limite < this.total()) {
      this.paginaActual.update(p => p + 1);
      this.cargar();
    }
  }

  anterior() {
    if (this.paginaActual() > 1) {
      this.paginaActual.update(p => p - 1);
      this.cargar();
    }
  }

  eliminar(foto: Foto) {
    this.fotosService.eliminar(foto.id).subscribe({
      next: () => this.fotos.update((lista) => lista.filter((f) => f.id !== foto.id)),
      error: (e) => alert(e.status === 403 ? 'Solo un admin puede eliminar' : 'Error al eliminar'),
    });
  }

  cambiarCalificacion(foto: Foto, event: Event) {
    const input = event.target as HTMLInputElement;
    const nuevaCalificacion = Number(input.value);
    
    if (nuevaCalificacion < 0 || nuevaCalificacion > 5) return;

    this.fotosService.actualizarCalificacion(foto.id, nuevaCalificacion).subscribe({
      next: () => {
        this.fotos.update((lista) => 
          lista.map((f) => f.id === foto.id ? { ...f, calificacion: nuevaCalificacion } : f)
        );
      },
      error: (e) => alert(e.status === 403 ? 'Solo un admin puede editar' : 'Error al actualizar')
    });
  }
}