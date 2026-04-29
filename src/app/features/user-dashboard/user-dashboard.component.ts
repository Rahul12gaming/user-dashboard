import { AsyncPipe, CommonModule } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ComponentRef,
  DestroyRef,
  ElementRef,
  inject,
  OnDestroy,
  ViewChild,
  ViewContainerRef
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BehaviorSubject, combineLatest, map, startWith, take, tap } from 'rxjs';
import type { Chart } from 'chart.js';
import { USER_ROLES, User, UserRole } from '../../models/user.model';
import { UserService } from '../../services/user.service';
import type { UserFormComponent } from '../user-form/user-form.component';

interface PaginationState {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  startIndex: number;
  endIndex: number;
}

@Component({
  selector: 'app-user-dashboard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, AsyncPipe],
  templateUrl: './user-dashboard.component.html',
  styleUrl: './user-dashboard.component.css'
})
export class UserDashboardComponent implements AfterViewInit, OnDestroy {
  @ViewChild('chartCanvas') private readonly chartCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('modalHost', { read: ViewContainerRef }) private readonly modalHost?: ViewContainerRef;

  readonly roles = USER_ROLES;
  readonly filterControl = new FormControl('', { nonNullable: true });
  readonly pageSize = 5;
  private readonly changeDetectorRef = inject(ChangeDetectorRef);
  private readonly pageSubject = new BehaviorSubject(1);
  private readonly destroyRef = inject(DestroyRef);
  private readonly userService = inject(UserService);
  private chart: Chart<'pie', number[], string> | null = null;
  private chartConstructor?: typeof import('chart.js/auto').default;
  private formComponentRef?: ComponentRef<UserFormComponent>;
  private readonly chartPalette = this.readChartPalette();

  readonly users$ = this.userService.users$;
  readonly roleCounts$ = this.users$.pipe(map((users) => this.buildRoleCounts(users)));
  isChartLoading = true;
  isFormLoading = false;
  isModalOpen = false;

  readonly filteredUsers$ = combineLatest([
    this.users$,
    this.filterControl.valueChanges.pipe(startWith(this.filterControl.value))
  ]).pipe(
    map(([users, filter]) => {
      const normalizedFilter = filter.trim().toLowerCase();

      if (!normalizedFilter) {
        return users;
      }

      return users.filter((user) =>
        [user.name, user.email, user.role].some((value) =>
          value.toLowerCase().includes(normalizedFilter)
        )
      );
    }),
    tap((users) => {
      const totalPages = Math.max(1, Math.ceil(users.length / this.pageSize));
      if (this.pageSubject.value > totalPages) {
        this.pageSubject.next(totalPages);
      }
    })
  );

  readonly paginationState$ = combineLatest([this.filteredUsers$, this.pageSubject]).pipe(
    map(([users, currentPage]): PaginationState => {
      const totalItems = users.length;
      const totalPages = Math.max(1, Math.ceil(totalItems / this.pageSize));
      const safePage = Math.min(currentPage, totalPages);
      const startIndex = totalItems === 0 ? 0 : (safePage - 1) * this.pageSize + 1;
      const endIndex = Math.min(totalItems, safePage * this.pageSize);

      return { currentPage: safePage, totalPages, totalItems, startIndex, endIndex };
    })
  );

  readonly paginatedUsers$ = combineLatest([this.filteredUsers$, this.paginationState$]).pipe(
    map(([users, pagination]) => {
      const start = (pagination.currentPage - 1) * this.pageSize;
      return users.slice(start, start + this.pageSize);
    })
  );

  ngAfterViewInit(): void {
    void this.initializeChart();

    this.users$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((users) => {
      this.updateChart(users);
    });
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
    this.formComponentRef?.destroy();
  }

  async openAddUserModal(): Promise<void> {
    if (this.isModalOpen || this.isFormLoading) {
      return;
    }

    this.isModalOpen = true;
    this.isFormLoading = true;
    this.changeDetectorRef.detectChanges();

    if (!this.modalHost) {
      this.closeModal();
      return;
    }

    try {
      const { UserFormComponent: LazyUserFormComponent } = await import(
        '../user-form/user-form.component'
      );

      this.modalHost.clear();
      this.formComponentRef = this.modalHost.createComponent(LazyUserFormComponent);

      this.formComponentRef.instance.submitted.subscribe((user) => {
        this.userService.addUser(user);
        this.pageSubject.next(1);
        this.closeModal();
      });

      this.formComponentRef.instance.cancelled.subscribe(() => {
        this.closeModal();
      });
    } finally {
      this.isFormLoading = false;
    }
  }

  closeModal(): void {
    this.formComponentRef?.destroy();
    this.formComponentRef = undefined;
    this.modalHost?.clear();
    this.isModalOpen = false;
    this.isFormLoading = false;
  }

  previousPage(): void {
    const nextPage = Math.max(1, this.pageSubject.value - 1);
    this.pageSubject.next(nextPage);
  }

  nextPage(totalPages: number): void {
    const nextPage = Math.min(totalPages, this.pageSubject.value + 1);
    this.pageSubject.next(nextPage);
  }

  trackByEmail(_: number, user: User): string {
    return user.email;
  }

  private async initializeChart(): Promise<void> {
    const chartModule = await import('chart.js/auto');
    this.chartConstructor = chartModule.default;

    const canvas = this.chartCanvas?.nativeElement;
    if (!canvas || !this.chartConstructor) {
      return;
    }

    this.chart = new this.chartConstructor(canvas, {
      type: 'pie',
      data: {
        labels: this.roles,
        datasets: [
          {
            data: [],
            backgroundColor: this.chartPalette.backgroundColor,
            borderColor: this.chartPalette.borderColor,
            borderWidth: 4,
            hoverOffset: 12
          }
        ]
      },
      options: {
        animation: {
          duration: 450
        },
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              boxWidth: 14,
              color: this.chartPalette.legendColor,
              font: {
                family: 'Arial',
                size: 12,
                weight: 600
              },
              padding: 18
            }
          },
          tooltip: {
            padding: 12
          }
        }
      }
    });

    this.isChartLoading = false;
    this.userService.users$.pipe(take(1)).subscribe((users) => this.updateChart(users));
  }

  private updateChart(users: User[]): void {
    if (!this.chart) {
      return;
    }

    const roleCounts = this.buildRoleCounts(users);
    this.chart.data.datasets[0].data = this.roles.map((role) => roleCounts[role]);
    this.chart.update();
  }

  private buildRoleCounts(users: User[]): Record<UserRole, number> {
    return users.reduce<Record<UserRole, number>>(
      (counts, user) => ({
        ...counts,
        [user.role]: counts[user.role] + 1
      }),
      { Admin: 0, Editor: 0, Viewer: 0 }
    );
  }

  private readChartPalette(): {
    backgroundColor: [string, string, string];
    borderColor: string;
    legendColor: string;
  } {
    if (typeof window === 'undefined') {
      return {
        backgroundColor: ['#1c4980', '#5d7699', '#b8cbe3'],
        borderColor: '#ffffff',
        legendColor: '#383838'
      };
    }

    const styles = getComputedStyle(document.documentElement);

    return {
      backgroundColor: [
        styles.getPropertyValue('--brand').trim(),
        styles.getPropertyValue('--brand-mid').trim(),
        styles.getPropertyValue('--brand-pale').trim()
      ],
      borderColor: styles.getPropertyValue('--white').trim(),
      legendColor: styles.getPropertyValue('--ink').trim()
    };
  }
}
