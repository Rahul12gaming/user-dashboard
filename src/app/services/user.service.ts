import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { User } from '../models/user.model';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private readonly usersSubject = new BehaviorSubject<User[]>([
    { name: 'Ariana Blake', email: 'ariana.blake@example.com', role: 'Admin' },
    { name: 'Marcus Chen', email: 'marcus.chen@example.com', role: 'Editor' },
    { name: 'Noah Rivera', email: 'noah.rivera@example.com', role: 'Viewer' },
    { name: 'Sofia Patel', email: 'sofia.patel@example.com', role: 'Editor' },
    { name: 'Lena Morris', email: 'lena.morris@example.com', role: 'Viewer' },
    { name: 'Ethan Cole', email: 'ethan.cole@example.com', role: 'Admin' }
  ]);

  readonly users$ = this.usersSubject.asObservable();

  addUser(user: User): void {
    this.usersSubject.next([...this.usersSubject.value, user]);
  }
}
