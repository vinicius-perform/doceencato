export type UserRole = 'admin' | 'confeitaria' | 'papelaria';

export type OrderStatus =
  | 'pendente'
  | 'confirmado'
  | 'em_producao'
  | 'aguardando_material'
  | 'finalizado'
  | 'entregue'
  | 'atrasado'
  | 'cancelado';

export type PriorityLevel = 'baixa' | 'normal' | 'alta' | 'urgente';

export type OrderModality = 'retirada' | 'entrega';

export type SectorType = 'confeitaria' | 'papelaria' | 'ambos';

export type PaperworkStatus =
  | 'aguardando_arte'
  | 'criando_arte'
  | 'aguardando_aprovacao'
  | 'arte_aprovada'
  | 'impressao'
  | 'corte'
  | 'montagem'
  | 'conferencia'
  | 'kit_separado'
  | 'pronto_envio'
  | 'enviado'
  | 'recebido_confeitaria';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  phone?: string;
  avatar_url?: string;
  is_active: boolean;
  created_at?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address?: string;
  notes?: string;
  created_at?: string;
  updated_at?: string;
}

export interface ProductPaperworkDependency {
  id: string;
  product_id: string;
  element_name: string;
  quantity_multiplier: number;
  paper_type?: string;
  dimensions?: string;
  notes?: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  sector: SectorType;
  unit: string;
  price: number;
  cost?: number;
  description?: string;
  image_url?: string;
  is_active: boolean;
  paperwork_dependencies?: ProductPaperworkDependency[];
}

export interface KitItem {
  id: string;
  kit_id: string;
  product_id: string;
  default_quantity: number;
  product?: Product;
}

export interface Kit {
  id: string;
  name: string;
  item_count: number;
  price: number;
  description?: string;
  image_url?: string;
  is_active: boolean;
  kit_items?: KitItem[];
}

export interface CakeChecklistItem {
  id: string;
  title: string;
  done: boolean;
}

export interface Cake {
  id: string;
  order_id: string;
  cake_type: string;
  weight_kg: number;
  quantity: number;
  tier_count: number;
  shape: string;
  batter: string;
  fillings: string;
  frosting: string;
  chantininho: boolean;
  pasta_americana: boolean;
  colors?: string;
  decoration?: string;
  modelings?: string;
  name_and_age?: string;
  cake_topper: boolean;
  topper_notes?: string;
  paperwork_responsible?: string; // e.g. "Lívia" or custom
  paperwork_instructions?: string; // What Lívia or the responsible person needs to do
  delivery_to_kitchen_time?: string; // Scheduled deadline to deliver to the kitchen
  reference_images?: string[];
  special_notes?: string;
  production_start?: string;
  production_deadline?: string;
  unit_price: number;
  checklist: CakeChecklistItem[];
  created_at?: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id?: string;
  kit_id?: string;
  item_name: string;
  category?: string;
  sector: SectorType;
  quantity: number;
  unit_price: number;
  cost?: number;
  produced_quantity: number;
  separated_quantity: number;
  notes?: string;
  custom_details?: Record<string, any>;
}

export interface Order {
  id: string;
  order_number: string;
  customer_id?: string;
  customer_name: string;
  customer_phone: string;
  birthday_person: string;
  age?: number;
  event_type: string;
  theme: string;
  colors?: string;
  event_date: string;
  event_time?: string;
  pickup_date?: string;
  pickup_time?: string;
  dispatch_date?: string;
  dispatch_time?: string;
  estimated_arrival_time?: string;
  actual_dispatch_time?: string;
  actual_arrival_time?: string;
  delivery_address?: string;
  modality: OrderModality;
  assigned_to?: string;
  sectors: SectorType;
  general_notes?: string;
  reference_images?: string[];
  priority: PriorityLevel;
  status: OrderStatus;
  total_amount: number;
  discount_amount: number;
  delivery_fee: number;
  version: number;
  is_archived: boolean;
  archived_at?: string;
  created_at?: string;
  updated_at?: string;
  // Associated entities
  cakes?: Cake[];
  items?: OrderItem[];
  paperwork_demands?: PaperworkDemand[];
  payments?: OrderPayment[];
  delivery?: Delivery;
}

export interface PaperworkChecklistItem {
  id: string;
  title: string;
  done: boolean;
}

export interface PaperworkDemand {
  id: string;
  order_id?: string;
  cake_id?: string;
  order_item_id?: string;
  title: string;
  element_type: string;
  quantity: number;
  produced_quantity: number;
  separated_quantity: number;
  dimensions?: string;
  paper_type?: string;
  colors?: string;
  notes?: string;
  art_urls?: string[];
  internal_deadline?: string;
  delivery_to_kitchen_time?: string;
  event_date?: string;
  priority: PriorityLevel;
  status: PaperworkStatus;
  assigned_to?: string;
  standalone_client?: string;
  standalone_theme?: string;
  dispatched_at?: string;
  dispatched_by?: string;
  received_at?: string;
  received_by?: string;
  checklist?: PaperworkChecklistItem[];
  created_at?: string;
  updated_at?: string;
  // Nested order reference for calendar/kanban cards
  order?: {
    order_number: string;
    customer_name: string;
    birthday_person: string;
    age?: number;
    theme: string;
    event_date: string;
    reference_images?: string[];
  };
  cake_info?: {
    cake_type?: string;
    weight_kg?: number;
    tier_count?: number;
    shape?: string;
    frosting?: string;
    name_and_age?: string;
    model_photo?: string;
    instructions?: string;
  };
}

export interface DeliveryChecklistItem {
  id: string;
  title: string;
  checked: boolean;
}

export interface Delivery {
  id: string;
  order_id: string;
  carrier_name?: string;
  carrier_phone?: string;
  delivery_address?: string;
  package_count: number;
  scheduled_departure?: string;
  actual_departure?: string;
  scheduled_arrival?: string;
  actual_arrival?: string;
  pre_departure_checklist: DeliveryChecklistItem[];
  notes?: string;
  delivered_at?: string;
  received_by_customer_name?: string;
  order?: Order;
}

export interface OrderMessage {
  id: string;
  order_id: string;
  sender_id?: string;
  sender_name: string;
  sender_role: UserRole;
  content: string;
  attachments?: string[];
  created_at: string;
}

export interface ProductionTask {
  id: string;
  title: string;
  description?: string;
  assigned_to?: string;
  sector: SectorType;
  priority: PriorityLevel;
  deadline?: string;
  status: 'pendente' | 'em_andamento' | 'concluida' | 'cancelada';
  checklist: CakeChecklistItem[];
  created_by?: string;
  created_at: string;
}

export interface AppNotification {
  id: string;
  user_id?: string;
  target_role?: UserRole;
  order_id?: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'alert';
  is_read: boolean;
  created_at: string;
}

export interface OrderPayment {
  id: string;
  order_id: string;
  amount: number;
  payment_method: 'pix' | 'cartao_credito' | 'cartao_debito' | 'dinheiro' | 'transferencia';
  status: 'confirmado' | 'pendente';
  payment_date: string;
  receipt_url?: string;
  notes?: string;
  created_at?: string;
}

export interface Expense {
  id: string;
  order_id?: string;
  category: string;
  description: string;
  amount: number;
  expense_date: string;
  created_at?: string;
}

export interface MaterialExpense {
  id: string;
  sector: 'confeitaria' | 'papelaria';
  material_name: string;
  quantity: number;
  unit: string;
  unit_price: number;
  total_amount: number;
  expense_date: string;
  notes?: string;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
}

export interface StationeryMaterial {
  id: string;
  name: string;
  category: string;
  unit: string;
  stock_quantity: number;
  min_quantity: number;
  reorder_quantity: number;
  purchased_quantity: number;
  last_unit_price: number;
  total_spent: number;
  last_purchase_date?: string;
  notes?: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ActivityLog {
  id: string;
  order_id?: string;
  user_id?: string;
  user_name: string;
  action: string;
  field_affected?: string;
  old_value?: any;
  new_value?: any;
  details?: string;
  created_at: string;
}

export interface CompanySettings {
  id: string;
  company_name: string;
  slogan: string;
  logo_url?: string;
  contact_phone?: string;
  contact_email?: string;
  business_hours?: { dias: string; horario: string };
  internal_deadlines?: { papelaria_horas_antes: number; preparo_massa_horas_antes: number };
}
