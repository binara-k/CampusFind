export interface Item {
  id: number;
  name: string;
  category: string;
  location: string;
  date: string;
  time: string;
  description: string;
  status: 'Lost' | 'Available' | 'Returned' | 'Claimed' | 'Matched';
  type: 'lost' | 'found';
  image: string;
}
