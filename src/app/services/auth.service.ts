import { Injectable } from '@angular/core';
import { Auth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, authState, sendPasswordResetEmail, GoogleAuthProvider, signInWithPopup } from '@angular/fire/auth';
import { Firestore, doc, setDoc, getDoc, onSnapshot } from '@angular/fire/firestore';
import { User, UserProfile } from '../models';
import { Observable, from, of } from 'rxjs';
import { switchMap, map } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  currentUser$: Observable<User | null>;

  constructor(
    private auth: Auth,
    private firestore: Firestore
  ) {
    this.currentUser$ = authState(this.auth).pipe(
      switchMap(user => {
        if (user) {
          return from(this.getUserData(user.uid));
        }
        return of(null);
      })
    );
  }

  // Register new user with email and password
  async register(userProfile: UserProfile, password: string): Promise<User> {
    try {
      // Create Firebase Auth user
      const userCredential = await createUserWithEmailAndPassword(
        this.auth,
        userProfile.email,
        password
      );

      const user = userCredential.user;

      // Create user document in Firestore
      const userData: User = {
        id: user.uid,
        firstName: userProfile.firstName,
        lastName: userProfile.lastName,
        email: userProfile.email,
        profilePhoto: userProfile.profilePhoto || '',
        balance: 0,
        role: 'user', // 👈 Default role
        createdAt: new Date()
      };

      await setDoc(doc(this.firestore, 'users', user.uid), userData);
      
      return userData;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Login with email and password
  async login(email: string, password: string): Promise<User> {
    try {
      const userCredential = await signInWithEmailAndPassword(
        this.auth,
        email,
        password
      );

      const userData = await this.getUserData(userCredential.user.uid);
      if (!userData) {
        throw new Error('User data not found in Firestore');
      }

      return userData;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Login with Google
  async loginWithGoogle(): Promise<User> {
    try {
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(this.auth, provider);
      const user = userCredential.user;

      // Check if user exists in Firestore
      let userData = await this.getUserData(user.uid);

      if (!userData) {
        // Create new user document if first time login
        const [firstName, ...lastNameParts] = (user.displayName || 'User').split(' ');
        userData = {
          id: user.uid,
          firstName: firstName,
          lastName: lastNameParts.join(' ') || '',
          email: user.email || '',
          profilePhoto: user.photoURL || '',
          balance: 0,
          role: 'user',
          createdAt: new Date()
        };
        await setDoc(doc(this.firestore, 'users', user.uid), userData);
      }

      return userData;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Send password reset email
  async sendPasswordReset(email: string): Promise<void> {
    try {
      await sendPasswordResetEmail(this.auth, email);
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Logout current user
  async logout(): Promise<void> {
    try {
      await signOut(this.auth);
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Get current authenticated user
  getCurrentUser() {
    return this.auth.currentUser;
  }

  // Get user data from Firestore
  private async getUserData(uid: string): Promise<User | null> {
    try {
      const userDoc = await getDoc(doc(this.firestore, 'users', uid));
      if (userDoc.exists()) {
        return userDoc.data() as User;
      }
      return null;
    } catch (error) {
      console.error('Error getting user data:', error);
      return null;
    }
  }

  // Get reactive user profile
  getUserProfile(uid: string): Observable<User | null> {
    const userDocRef = doc(this.firestore, 'users', uid);
    return new Observable<User | null>(observer => {
      const unsubscribe = onSnapshot(userDocRef, (doc) => {
        if (doc.exists()) {
          observer.next(doc.data() as User);
        } else {
          observer.next(null);
        }
      }, (error) => {
        observer.error(error);
      });
      return () => unsubscribe();
    });
  }

  // Update user profile
  async updateProfile(updates: Partial<User>): Promise<void> {
    const user = this.getCurrentUser();
    if (!user) {
      throw new Error('No authenticated user');
    }

    try {
      await setDoc(
        doc(this.firestore, 'users', user.uid),
        { ...updates, updatedAt: new Date() },
        { merge: true }
      );
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Update user balance (for Starpay)
  async updateBalance(newBalance: number): Promise<void> {
    await this.updateProfile({ balance: newBalance });
  }

  // Check if user is authenticated
  isAuthenticated(): boolean {
    return !!this.auth.currentUser;
  }

  // Get user ID
  getUserId(): string | null {
    return this.auth.currentUser?.uid || null;
  }

  // Handle Firebase errors
  private handleError(error: any): Error {
    let message = 'An unknown error occurred';
    
    if (error.code) {
      switch (error.code) {
        case 'auth/email-already-in-use':
          message = 'This email is already registered';
          break;
        case 'auth/invalid-email':
          message = 'Invalid email address';
          break;
        case 'auth/weak-password':
          message = 'Password should be at least 6 characters';
          break;
        case 'auth/user-not-found':
          message = 'User not found';
          break;
        case 'auth/wrong-password':
          message = 'Incorrect password';
          break;
        case 'auth/too-many-requests':
          message = 'Too many failed attempts. Please try again later';
          break;
        default:
          message = error.message || message;
      }
    }

    return new Error(message);
  }
}
