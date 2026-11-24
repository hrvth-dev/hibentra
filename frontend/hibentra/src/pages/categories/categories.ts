
import {
  Component,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { finalize } from 'rxjs';

import { AuthService } from '../../auth/auth.service';
import {
  Category,
  CategoryPayload
} from '../../models/api.models';

import { CategoryService } from '../../services/category.service';
import { apiErrorMessage } from '../shared/api-error';

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './categories.html',
  styleUrl: './categories.css'
})
export class CategoriesPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly categoryService = inject(CategoryService);

  readonly auth = inject(AuthService);

  readonly isAdmin = computed(
    () => this.auth.user()?.role === 'ADMIN'
  );

  readonly categories = signal<Category[]>([]);
  readonly selectedCategory = signal<Category | null>(null);

  readonly loading = signal(false);
  readonly saving = signal(false);

  readonly formOpen = signal(false);
  readonly editingId = signal<number | null>(null);

  readonly error = signal('');
  readonly success = signal('');

  readonly form = this.fb.nonNullable.group({
    name: ['', [
      Validators.required,
      Validators.maxLength(100)
    ]],
    description: ['']
  });

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.loading.set(true);
    this.error.set('');

    this.categoryService.list()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: response => {
          this.categories.set(response.data.categories);
        },
        error: error => {
          this.error.set(apiErrorMessage(error));
        }
      });
  }

  startCreate(): void {
    if (!this.isAdmin()) return;

    this.editingId.set(null);
    this.selectedCategory.set(null);
    this.form.reset({
      name: '',
      description: ''
    });

    this.error.set('');
    this.success.set('');
    this.formOpen.set(true);
  }

  startEdit(category: Category): void {
    if (!this.isAdmin()) return;

    this.editingId.set(category.id);
    this.selectedCategory.set(null);

    this.form.setValue({
      name: category.name,
      description: category.description ?? ''
    });

    this.error.set('');
    this.success.set('');
    this.formOpen.set(true);
  }

  cancelForm(): void {
    this.formOpen.set(false);
    this.editingId.set(null);
  }

  saveCategory(): void {
    if (!this.isAdmin() || this.saving()) return;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('A kategória neve kötelező.');
      return;
    }

    const values = this.form.getRawValue();

    const data: CategoryPayload = {
      name: values.name.trim(),
      description: values.description.trim() || null
    };

    if (!data.name) {
      this.error.set('A kategória neve nem lehet üres.');
      return;
    }

    const id = this.editingId();

    const request = id === null
      ? this.categoryService.create(data)
      : this.categoryService.update(id, data);

    this.saving.set(true);
    this.error.set('');

    request
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.success.set(
            id === null
              ? 'Kategória sikeresen létrehozva.'
              : 'Kategória sikeresen módosítva.'
          );

          this.cancelForm();
          this.loadCategories();
        },
        error: error => {
          this.error.set(apiErrorMessage(error));
        }
      });
  }

  viewCategory(category: Category): void {
    this.error.set('');

    this.categoryService.getById(category.id).subscribe({
      next: response => {
        this.selectedCategory.set(response.data.category);
      },
      error: error => {
        this.error.set(apiErrorMessage(error));
      }
    });
  }

  deactivateCategory(category: Category): void {
    if (!this.isAdmin() || this.saving() || !category.isActive) {
      return;
    }

    if (!window.confirm(
      `Biztosan deaktiválod ezt a kategóriát: ${category.name}?`
    )) {
      return;
    }

    this.saving.set(true);
    this.error.set('');

    this.categoryService.deactivate(category.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.selectedCategory.set(null);
          this.success.set('Kategória sikeresen deaktiválva.');
          this.loadCategories();
        },
        error: error => {
          this.error.set(apiErrorMessage(error));
        }
      });
  }
}
