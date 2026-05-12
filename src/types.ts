import { Timestamp } from 'firebase/firestore';

export interface VideoShare {
  id?: string;
  url: string;
  password: string;
  title: string;
  createdAt: Timestamp;
}
