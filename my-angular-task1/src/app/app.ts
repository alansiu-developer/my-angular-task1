// src/app/app.ts
import {
  Component,
  signal,
  computed,
  inject,
  OnInit,
  Input,
  Output,
  EventEmitter,
  Signal
} from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, of, startWith, switchMap, tap } from 'rxjs';

// -------------------------------------------------
// Interfaces
// -------------------------------------------------
interface Post {
  userId: number;
  id: number;
  title: string;
  body: string;
}
interface Comment {
  postId: number;
  id: number;
  name: string;
  email: string;
  body: string;
}

// -------------------------------------------------
// ApiService (standalone, injectable)
// -------------------------------------------------
import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly base = 'https://jsonplaceholder.typicode.com';
  constructor(private http: HttpClient) { }

  getPosts(page = 1, limit = 20) {
    const start = (page - 1) * limit;
    return this.http.get<Post[]>(`${this.base}/posts?_start=${start}&_limit=${limit}`);
  }

  getComments(postId: number) {
    return this.http.get<Comment[]>(`${this.base}/posts/${postId}/comments`);
  }
}

// -------------------------------------------------
// Truncate Pipe (standalone)
// -------------------------------------------------
import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'truncate', standalone: true })
export class TruncatePipe implements PipeTransform {
  transform(value: string | null | undefined, limit = 150): string {
    if (!value) return '';
    return value.length > limit ? value.substring(0, limit) + '...' : value;
  }
}

// -------------------------------------------------
// PostCardComponent (standalone)
// -------------------------------------------------
@Component({
  selector: 'app-post-card',
  standalone: true,
  imports: [CommonModule, TruncatePipe],
  template: `
    <div class="post-card bg-white rounded-lg border border-gray-200 p-5">
      <h3 class="text-xl font-semibold text-gray-900 mb-2">{{ post().title }}</h3>
      <p class="text-gray-600 mb-4">{{ post().body | truncate }}</p>

      <div class="flex justify-between items-center text-sm text-gray-500">
        <span>User ID: {{ post().userId }}</span>
        <button (click)="toggleComments()"
                class="flex items-center gap-1 text-indigo-600 hover:text-indigo-800 font-medium">
          <span>{{ showComments() ? 'Hide' : 'Show' }} Comments ({{ commentCount() }})</span>
          <svg *ngIf="!loadingComments() && !showComments()" class="h-4 w-4" fill="none"
               stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
          </svg>
          <svg *ngIf="!loadingComments() && showComments()" class="h-4 w-4" fill="none"
               stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 15l7-7 7 7"/>
          </svg>
          <span *ngIf="loadingComments()" class="inline-block w-4 h-4 border-2 border-indigo-600 rounded-full border-t-transparent animate-spin"></span>
        </button>
      </div>

      <div *ngIf="showComments()" class="mt-5 pt-5 border-t border-gray-200">
        <h4 class="font-medium text-gray-800 mb-3">Comments</h4>

        <div *ngIf="loadingComments()" class="text-center py-4">
          <div class="inline-block w-6 h-6 border-2 border-indigo-600 rounded-full border-t-transparent animate-spin"></div>
        </div>

        <div *ngFor="let c of comments()" class="mb-4 p-3 bg-gray-50 rounded-md">
          <p class="font-medium text-gray-900">{{ c.name }}</p>
          <p class="text-sm text-gray-600">{{ c.email }}</p>
          <p class="mt-1 text-gray-700">{{ c.body }}</p>
        </div>

        <div *ngIf="!loadingComments() && !comments().length" class="text-gray-500 italic">
          No comments available.
        </div>
      </div>
    </div>
  `,
  styles: [':host { display: block; }']
})
export class PostCardComponent {
  @Input({ required: true }) post!: Signal<Post>;

  private api = inject(ApiService);

  showComments = signal(false);
  comments = signal<Comment[]>([]);
  commentCount = signal(0);
  loadingComments = signal(false);

  toggleComments() {
    if (this.showComments()) {
      this.showComments.set(false);
      return;
    }
    this.showComments.set(true);
    this.loadingComments.set(true);

    this.api.getComments(this.post().id).subscribe({
      next: (data) => {
        this.comments.set(data);
        this.commentCount.set(data.length);
        this.loadingComments.set(false);
      },
      error: () => {
        this.comments.set([]);
        this.commentCount.set(0);
        this.loadingComments.set(false);
      }
    });
  }
}

// -------------------------------------------------
// PaginationComponent (standalone)
// -------------------------------------------------
@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [CommonModule],
  template: `
    <nav class="flex justify-center items-center gap-3 mt-8" aria-label="Pagination">
      <!-- Previous Button -->
      <button
        (click)="changePage(currentPage() - 1)"
        [disabled]="currentPage() === 1"
        class="pagination-btn"
        [class.disabled]="currentPage() === 1">
        <i class="bi bi-chevron-left"></i>
        <span class="ms-1">Previous</span>
      </button>

      <!-- Page Info -->
      <span class="px-4 py-2 text-sm font-medium text-white opacity-80">
        Page {{ currentPage() }} of {{ totalPages() }}
      </span>

      <!-- Next Button -->
      <button
        (click)="changePage(currentPage() + 1)"
        [disabled]="currentPage() === totalPages()"
        class="pagination-btn"
        [class.disabled]="currentPage() === totalPages()">
        <span class="me-1">Next</span>
        <i class="bi bi-chevron-right"></i>
      </button>
    </nav>
  `,
  styles: [`
    :host {
      display: block;
    }

    .pagination-btn {
      @apply flex items-center gap-1 px-4 py-2 rounded-lg text-sm font-medium
             bg-white bg-opacity-10 backdrop-blur-md border border-white border-opacity-20
             text-white hover:bg-opacity-20 hover:border-opacity-30
             transition-all duration-300;
    }

    .pagination-btn:disabled,
    .pagination-btn.disabled {
      @apply opacity-40 cursor-not-allowed hover:bg-opacity-10 hover:border-opacity-20;
    }

    .pagination-btn:not(:disabled):hover {
      @apply transform -translate-y-0.5 shadow-lg;
      box-shadow: 0 4px 15px rgba(167, 139, 250, 0.3);
    }
  `]
})



export class PaginationComponent {
  @Input({ required: true }) currentPage!: Signal<number>;
  @Input({ required: true }) totalPages!: Signal<number>;
  @Output() pageChange = new EventEmitter<number>();

  changePage(page: number) {
    if (page >= 1 && page <= this.totalPages()!) this.pageChange.emit(page);
  }
}

// -------------------------------------------------
// AppComponent (root)
// -------------------------------------------------
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    PostCardComponent,
    PaginationComponent,
    TruncatePipe
  ],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  private api = inject(ApiService);

  // ---- Signals ----
  currentPage = signal(1);
  totalPages = signal(5);               // 100 posts ÷ 20
  loading = signal(false);

  // ---- Load posts reactively ----
  private posts$ = toObservable(this.currentPage).pipe(
    tap(() => this.loading.set(true)),
    switchMap(page =>
      this.api.getPosts(page).pipe(
        tap(() => this.loading.set(false)),
        catchError(() => {
          this.loading.set(false);
          return of([]);
        }),
        startWith([])
      )
    )
  );

  postsSignal = toSignal(this.posts$, { initialValue: [] });
  postSignals = computed(() =>
    this.postsSignal().map(post => signal(post))
  );

  // === Selection & Comments ===
  selectedPostIndex = signal<number | null>(null);

  // Fixed: Properly typed and safe
  selectedPostSignal = computed<Signal<Post> | null>(() => {
    const idx = this.selectedPostIndex();
    if (idx === null) return null;
    const signals = this.postSignals();
    return signals[idx] ?? null;
  });

  // Safe accessor for template
  selectedPost = computed<Post | null>(() => {
    const sig = this.selectedPostSignal();
    return sig ? sig() : null;
  });

  selectedComments = signal<Comment[]>([]);
  selectedCommentsLoading = signal(false);

  // === Lifecycle ===
  ngOnInit(): void {
    console.log('App initialized');
  }

  // === Methods ===
  onPageChange(page: number) {
    this.currentPage.set(page);
    this.selectedPostIndex.set(null); // Reset selection on page change
  }

  selectPost(index: number) {
    this.selectedPostIndex.set(index);
    this.selectedComments.set([]);
    this.selectedCommentsLoading.set(true);

    const postId = this.postSignals()[index]().id;
    this.api.getComments(postId).subscribe({
      next: (data) => {
        this.selectedComments.set(data);
        this.selectedCommentsLoading.set(false);
      },
      error: () => {
        this.selectedComments.set([]);
        this.selectedCommentsLoading.set(false);
      }
    });
  }
}