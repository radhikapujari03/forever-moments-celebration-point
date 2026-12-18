import api from './api';

export async function fetchApiHealth() {
  return api.get('/health');
}
