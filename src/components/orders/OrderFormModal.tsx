import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Minus,
  Trash2,
  Upload,
  Calendar,
  Clock,
  MapPin,
  User,
  Phone,
  Cake as CakeIcon,
  Package,
  Layers,
  Save,
  AlertCircle,
  CheckCircle2,
  DollarSign,
  Palette,
  CheckSquare,
  Square,
  Image as ImageIcon,
  Sparkles,
  Camera,
  Scissors,
  FileText
} from 'lucide-react';
import { Order, Cake, OrderItem, Kit, Product, UserProfile } from '../../types';
import { orderService, OrderPayload } from '../../services/orderService';
import { catalogService } from '../../services/catalogService';
import { storageService } from '../../services/storageService';

interface OrderFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderToEdit?: Order | null;
  onOrderSaved: (savedOrderId?: string) => void;
  currentUser?: UserProfile | null;
}

const DEFAULT_CAKE_CHECKLIST = [
  { id: 'compra', title: 'Compra de ingredientes', done: false },
  { id: 'massa', title: 'Preparo da massa', done: false },
  { id: 'recheios', title: 'Preparo dos recheios', done: false },
  { id: 'montagem', title: 'Montagem', done: false },
  { id: 'blindagem', title: 'Blindagem', done: false },
  { id: 'cobertura', title: 'Cobertura', done: false },
  { id: 'decoracao', title: 'Decoração', done: false },
  { id: 'topo', title: 'Aplicação do topo', done: false },
  { id: 'conferencia', title: 'Conferência', done: false },
  { id: 'embalagem', title: 'Embalagem', done: false },
  { id: 'finalizacao', title: 'Finalização', done: false },
];

export const STANDARD_SWEETS_PRESET = [
  { id: 'pirulitos', name: 'Pirulitos', category: 'Doces Personalizados', defaultPrice: 11.00, unit: 'un' },
  { id: 'cupcake_simples', name: 'Cupcake Simples', category: 'Doces Personalizados', defaultPrice: 12.00, unit: 'un' },
  { id: 'cupcake_3d', name: 'Cupcake 3D', category: 'Doces Personalizados', defaultPrice: 15.00, unit: 'un' },
  { id: 'trufas_simples_m', name: 'Trufas Simples M', category: 'Doces Personalizados', defaultPrice: 7.50, unit: 'un' },
  { id: 'trufas_m_3d', name: 'Trufas M 3D', category: 'Doces Personalizados', defaultPrice: 15.00, unit: 'un' },
  { id: 'cone_trufado', name: 'Cone Trufado', category: 'Doces Personalizados', defaultPrice: 15.00, unit: 'un' },
  { id: 'cone_trufado_3d', name: 'Cone Trufado 3D', category: 'Doces Personalizados', defaultPrice: 18.00, unit: 'un' },
  { id: 'bolo_palito_p', name: 'Bolo no Palito P', category: 'Doces Personalizados', defaultPrice: 11.00, unit: 'un' },
  { id: 'bolo_palito_g', name: 'Bolo no Palito G', category: 'Doces Personalizados', defaultPrice: 13.00, unit: 'un' },
  { id: 'maca', name: 'Maçã', category: 'Doces Personalizados', defaultPrice: 15.00, unit: 'un' },
  { id: 'porta_retrato', name: 'Porta-Retrato', category: 'Doces Personalizados', defaultPrice: 15.00, unit: 'un' },
  { id: 'trufado', name: 'Trufado', category: 'Doces Personalizados', defaultPrice: 9.00, unit: 'un' },
  { id: 'trufa_quadrada', name: 'Trufa Quadrada', category: 'Doces Personalizados', defaultPrice: 9.00, unit: 'un' },
];

export const OrderFormModal: React.FC<OrderFormModalProps> = ({
  isOpen,
  onClose,
  orderToEdit,
  onOrderSaved,
  currentUser,
}) => {
  // General details
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [birthdayPerson, setBirthdayPerson] = useState('');
  const [age, setAge] = useState<number | ''>('');
  const [eventType, setEventType] = useState('Aniversário');
  const [theme, setTheme] = useState('');
  const [colors, setColors] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState('');
  const [pickupDate, setPickupDate] = useState('');
  const [pickupTime, setPickupTime] = useState('14:00');
  const [dispatchDate, setDispatchDate] = useState('');
  const [dispatchTime, setDispatchTime] = useState('');
  const [estimatedArrival, setEstimatedArrival] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [modality, setModality] = useState<'retirada' | 'entrega'>('retirada');
  const [assignedTo, setAssignedTo] = useState('');
  const [sectors, setSectors] = useState<'confeitaria' | 'papelaria' | 'ambos'>('ambos');
  const [generalNotes, setGeneralNotes] = useState('');
  const [priority, setPriority] = useState<'baixa' | 'normal' | 'alta' | 'urgente'>('normal');
  const [status, setStatus] = useState<string>('pendente');
  const [referenceImages, setReferenceImages] = useState<string[]>([]);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [deliveryFee, setDeliveryFee] = useState<number>(0);

  // Cakes array
  const [cakes, setCakes] = useState<Partial<Cake>[]>([]);

  // Products and Kits array
  const [items, setItems] = useState<Partial<OrderItem>[]>([]);

  // Catalog data for select dropdowns
  const [productsList, setProductsList] = useState<Product[]>([]);
  const [kitsList, setKitsList] = useState<Kit[]>([]);

  // UI state
  const [activeSection, setActiveSection] = useState<'geral' | 'bolos' | 'itens' | 'financeiro'>('geral');
  const [savingStatus, setSavingStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingCakeImageIdx, setUploadingCakeImageIdx] = useState<number | null>(null);

  // Load catalog on mount
  useEffect(() => {
    catalogService.getProducts(true).then(setProductsList);
    catalogService.getKits(true).then(setKitsList);
  }, []);

  // Populate form if editing
  useEffect(() => {
    if (orderToEdit) {
      setCustomerName(orderToEdit.customer_name || '');
      setCustomerPhone(orderToEdit.customer_phone || '');
      setBirthdayPerson(orderToEdit.birthday_person || '');
      setAge(orderToEdit.age || '');
      setEventType(orderToEdit.event_type || 'Aniversário');
      setTheme(orderToEdit.theme || '');
      setColors(orderToEdit.colors || '');
      setEventDate(orderToEdit.event_date || '');
      setEventTime(orderToEdit.event_time || '');
      setPickupDate(orderToEdit.pickup_date || '');
      setPickupTime(orderToEdit.pickup_time || '');
      setDispatchDate(orderToEdit.dispatch_date || '');
      setDispatchTime(orderToEdit.dispatch_time || '');
      setEstimatedArrival(orderToEdit.estimated_arrival_time || '');
      setDeliveryAddress(orderToEdit.delivery_address || '');
      setModality(orderToEdit.modality || 'retirada');
      setAssignedTo(orderToEdit.assigned_to || '');
      setSectors(orderToEdit.sectors || 'ambos');
      setGeneralNotes(orderToEdit.general_notes || '');
      setPriority(orderToEdit.priority || 'normal');
      setStatus(orderToEdit.status || 'pendente');
      setReferenceImages(orderToEdit.reference_images || []);
      setDiscountAmount(orderToEdit.discount_amount || 0);
      setDeliveryFee(orderToEdit.delivery_fee || 0);

      if (orderToEdit.cakes && orderToEdit.cakes.length > 0) {
        setCakes(orderToEdit.cakes);
      } else {
        setCakes([]);
      }

      if (orderToEdit.items && orderToEdit.items.length > 0) {
        setItems(orderToEdit.items);
      } else {
        setItems([]);
      }
    } else {
      // Default reset
      setCustomerName('');
      setCustomerPhone('');
      setBirthdayPerson('');
      setAge('');
      setEventType('Aniversário');
      setTheme('');
      setColors('');
      setEventDate(new Date().toISOString().split('T')[0]);
      setEventTime('16:00');
      setPickupDate(new Date().toISOString().split('T')[0]);
      setPickupTime('14:00');
      setDispatchDate('');
      setDispatchTime('');
      setEstimatedArrival('');
      setDeliveryAddress('');
      setModality('retirada');
      setAssignedTo(currentUser?.full_name || '');
      setSectors('ambos');
      setGeneralNotes('');
      setPriority('normal');
      setStatus('pendente');
      setReferenceImages([]);
      setDiscountAmount(0);
      setDeliveryFee(0);
      setCakes([]);
      setItems([]);
    }
  }, [orderToEdit, isOpen]);

  if (!isOpen) return null;

  // Add a new cake
  const handleAddCake = () => {
    const newCake: Partial<Cake> = {
      cake_type: 'Bolo Chantininho',
      weight_kg: 1.5,
      quantity: 1,
      tier_count: 1,
      shape: 'Redondo',
      batter: 'Baunilha',
      fillings: 'Brigadeiro & Ninho',
      frosting: 'Chantininho',
      chantininho: true,
      pasta_americana: false,
      colors: colors || 'Conforme tema',
      decoration: 'Espatulado com brilho',
      name_and_age: `${birthdayPerson || ''} ${age ? age + ' anos' : ''}`.trim(),
      cake_topper: true,
      paperwork_responsible: 'Lívia',
      paperwork_instructions: '',
      delivery_to_kitchen_time: '12:00',
      topper_notes: `Topo temático: ${theme || 'Personalizado'}`,
      unit_price: 130.0,
      reference_images: [],
      checklist: DEFAULT_CAKE_CHECKLIST.map((item) => ({ ...item })),
    };
    setCakes([...cakes, newCake]);
    setActiveSection('bolos');
  };

  const handleUpdateCake = (index: number, field: string, value: any) => {
    const updated = [...cakes];
    updated[index] = { ...updated[index], [field]: value };
    setCakes(updated);
  };

  const handleRemoveCake = (index: number) => {
    setCakes(cakes.filter((_, i) => i !== index));
  };

  // Upload cake model reference photo
  const handleCakeModelPhotoUpload = async (cIndex: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingCakeImageIdx(cIndex);
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const res = await storageService.uploadFile('orders-attachments', 'modelos-bolo', file);
      if (res.url) {
        const currentImgs = cakes[cIndex].reference_images || [];
        handleUpdateCake(cIndex, 'reference_images', [...currentImgs, res.url]);
      }
    }
    setUploadingCakeImageIdx(null);
  };

  const handleRemoveCakeModelPhoto = (cIndex: number, imgIdx: number) => {
    const currentImgs = cakes[cIndex].reference_images || [];
    handleUpdateCake(
      cIndex,
      'reference_images',
      currentImgs.filter((_, i) => i !== imgIdx)
    );
  };

  // Preset sweets helpers
  const getPresetQuantity = (sweetName: string): number => {
    const item = items.find((i) => i.item_name?.toLowerCase() === sweetName.toLowerCase());
    return item ? Number(item.quantity || 0) : 0;
  };

  const getPresetPrice = (sweetName: string, defaultPrice: number): number => {
    const item = items.find((i) => i.item_name?.toLowerCase() === sweetName.toLowerCase());
    return item && item.unit_price !== undefined ? Number(item.unit_price) : defaultPrice;
  };

  const handlePresetQuantityChange = (
    sweet: (typeof STANDARD_SWEETS_PRESET)[0],
    newQty: number,
    customPrice?: number
  ) => {
    const qty = Math.max(0, newQty);
    const existingIndex = items.findIndex(
      (i) => i.item_name?.toLowerCase() === sweet.name.toLowerCase()
    );

    const price = customPrice !== undefined ? customPrice : getPresetPrice(sweet.name, sweet.defaultPrice);

    if (qty > 0) {
      if (existingIndex >= 0) {
        const updated = [...items];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: qty,
          unit_price: price,
        };
        setItems(updated);
      } else {
        setItems([
          ...items,
          {
            item_name: sweet.name,
            category: sweet.category,
            sector: 'confeitaria',
            quantity: qty,
            unit_price: price,
            cost: Number((price * 0.4).toFixed(2)),
            produced_quantity: 0,
            separated_quantity: 0,
          },
        ]);
      }
    } else {
      if (existingIndex >= 0) {
        setItems(items.filter((_, idx) => idx !== existingIndex));
      }
    }
  };

  const handlePresetPriceChange = (
    sweet: (typeof STANDARD_SWEETS_PRESET)[0],
    newPrice: number
  ) => {
    const existingIndex = items.findIndex(
      (i) => i.item_name?.toLowerCase() === sweet.name.toLowerCase()
    );

    if (existingIndex >= 0) {
      const updated = [...items];
      updated[existingIndex] = {
        ...updated[existingIndex],
        unit_price: newPrice,
      };
      setItems(updated);
    }
  };

  // Add kit composition automatically
  const handleAddKit = (kitId: string) => {
    const kit = kitsList.find((k) => k.id === kitId);
    if (!kit) return;

    if (kit.kit_items && kit.kit_items.length > 0) {
      const newItems: Partial<OrderItem>[] = kit.kit_items.map((ki) => ({
        kit_id: kit.id,
        product_id: ki.product_id,
        item_name: `${ki.product?.name || 'Personalizado'} (Kit ${kit.item_count})`,
        category: ki.product?.category || 'Kit',
        sector: ki.product?.sector || 'confeitaria',
        quantity: ki.default_quantity,
        unit_price: 0,
        cost: ki.product?.cost || 0,
        produced_quantity: 0,
        separated_quantity: 0,
        notes: `Componente do ${kit.name}`,
      }));

      if (newItems.length > 0) {
        newItems[0].unit_price = kit.price;
      }
      setItems([...items, ...newItems]);
    } else {
      setItems([
        ...items,
        {
          kit_id: kit.id,
          item_name: kit.name,
          category: 'Kits',
          sector: 'confeitaria',
          quantity: 1,
          unit_price: kit.price,
          produced_quantity: 0,
          separated_quantity: 0,
        },
      ]);
    }
  };

  // Add individual custom product
  const handleAddProduct = (productId: string) => {
    const prod = productsList.find((p) => p.id === productId);
    if (!prod) return;

    setItems([
      ...items,
      {
        product_id: prod.id,
        item_name: prod.name,
        category: prod.category,
        sector: prod.sector,
        quantity: 10,
        unit_price: prod.price,
        cost: prod.cost || 0,
        produced_quantity: 0,
        separated_quantity: 0,
      },
    ]);
  };

  const handleUpdateItem = (index: number, field: string, value: any) => {
    const updated = [...items];
    updated[index] = { ...updated[index], [field]: value };
    setItems(updated);
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  // Reference images upload (Geral)
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingImage(true);
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const res = await storageService.uploadFile('orders-attachments', 'referencias', file);
      if (res.url) {
        setReferenceImages((prev) => [...prev, res.url!]);
      }
    }
    setUploadingImage(false);
  };

  // Calculate totals
  const cakesTotal = cakes.reduce((sum, c) => sum + Number(c.unit_price || 0) * Number(c.quantity || 1), 0);
  const itemsTotal = items.reduce((sum, i) => sum + Number(i.unit_price || 0) * Number(i.quantity || 1), 0);
  const totalAmount = cakesTotal + itemsTotal;
  const netTotal = totalAmount - Number(discountAmount || 0) + Number(deliveryFee || 0);

  // Submit Order
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingStatus('saving');
    setErrorMessage('');

    if (!customerName.trim() || !customerPhone.trim() || !theme.trim() || !eventDate) {
      setSavingStatus('error');
      setErrorMessage('Por favor, preencha os campos obrigatórios (Cliente, Telefone, Tema e Data).');
      setActiveSection('geral');
      return;
    }

    const payload: OrderPayload = {
      customer_name: customerName.trim(),
      customer_phone: customerPhone.trim(),
      birthday_person: birthdayPerson.trim() || customerName.trim(),
      age: age ? Number(age) : undefined,
      event_type: eventType,
      theme: theme.trim(),
      colors: colors.trim(),
      event_date: eventDate,
      event_time: eventTime || undefined,
      pickup_date: pickupDate || eventDate,
      pickup_time: pickupTime || undefined,
      dispatch_date: dispatchDate || undefined,
      dispatch_time: dispatchTime || undefined,
      estimated_arrival_time: estimatedArrival || undefined,
      delivery_address: deliveryAddress.trim() || undefined,
      modality,
      assigned_to: assignedTo.trim() || undefined,
      sectors,
      general_notes: generalNotes.trim() || undefined,
      reference_images: referenceImages,
      priority,
      status: status as any,
      total_amount: totalAmount,
      discount_amount: Number(discountAmount || 0),
      delivery_fee: Number(deliveryFee || 0),
      cakes,
      items,
    };

    const userProfile = currentUser ? { id: currentUser.id, name: currentUser.full_name } : undefined;

    if (orderToEdit) {
      const res = await orderService.updateOrder(orderToEdit.id, orderToEdit.version, payload, userProfile);
      if (res.error) {
        setSavingStatus('error');
        setErrorMessage(res.error);
      } else {
        setSavingStatus('saved');
        setTimeout(() => {
          onOrderSaved(res.data?.id || orderToEdit.id);
          onClose();
        }, 600);
      }
    } else {
      const res = await orderService.createOrder(payload, userProfile);
      if (res.error) {
        setSavingStatus('error');
        setErrorMessage(res.error);
      } else {
        setSavingStatus('saved');
        setTimeout(() => {
          onOrderSaved(res.data?.id);
          onClose();
        }, 600);
      }
    }
  };

  const totalSweetsCount = items.reduce((sum, i) => sum + Number(i.quantity || 0), 0);

  return (
    <div className="fixed inset-0 z-50 bg-grafite/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-3xl max-w-4xl w-full h-[94vh] shadow-dropdown border border-creme-dark flex flex-col overflow-hidden animate-in fade-in zoom-in-95">
        {/* Top Header */}
        <div className="px-6 py-4 border-b border-creme-dark flex items-center justify-between bg-creme-light">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-rose text-white flex items-center justify-center font-bold shadow-card">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-lg sm:text-xl font-bold text-grafite">
                {orderToEdit ? `Editar Pedido #${orderToEdit.order_number}` : 'Novo Pedido — Doce Encanto'}
              </h2>
              <p className="text-xs text-grafite-muted">
                {orderToEdit ? `Versão atual: v${orderToEdit.version}` : 'Cadastre os detalhes, bolos, modelo de referência e doces'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-creme text-grafite-muted hover:text-grafite">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="flex border-b border-creme-dark px-6 bg-creme-light/50 space-x-2 overflow-x-auto text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveSection('geral')}
            className={`py-3 px-3 border-b-2 flex items-center space-x-1.5 transition-colors whitespace-nowrap ${
              activeSection === 'geral'
                ? 'border-rose text-rose font-bold'
                : 'border-transparent text-grafite-muted hover:text-grafite'
            }`}
          >
            <User className="w-4 h-4" />
            <span>1. Informações Gerais</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('bolos')}
            className={`py-3 px-3 border-b-2 flex items-center space-x-1.5 transition-colors whitespace-nowrap ${
              activeSection === 'bolos'
                ? 'border-rose text-rose font-bold'
                : 'border-transparent text-grafite-muted hover:text-grafite'
            }`}
          >
            <CakeIcon className="w-4 h-4" />
            <span>2. Bolos & Modelo ({cakes.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('itens')}
            className={`py-3 px-3 border-b-2 flex items-center space-x-1.5 transition-colors whitespace-nowrap ${
              activeSection === 'itens'
                ? 'border-rose text-rose font-bold'
                : 'border-transparent text-grafite-muted hover:text-grafite'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>3. Doces & Kits ({totalSweetsCount} un)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('financeiro')}
            className={`py-3 px-3 border-b-2 flex items-center space-x-1.5 transition-colors whitespace-nowrap ${
              activeSection === 'financeiro'
                ? 'border-rose text-rose font-bold'
                : 'border-transparent text-grafite-muted hover:text-grafite'
            }`}
          >
            <DollarSign className="w-4 h-4" />
            <span>4. Valores (R$ {netTotal.toFixed(2)})</span>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Status Message */}
          {errorMessage && (
            <div className="p-3.5 bg-rose-faint border border-rose/30 rounded-2xl flex items-center space-x-2 text-xs text-rose-dark">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* SECTION 1: INFORMAÇÕES GERAIS */}
          {activeSection === 'geral' && (
            <div className="space-y-4 animate-in fade-in">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-grafite mb-1">
                    Nome da Cliente *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Ex: Mariana Silva"
                    className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-grafite text-xs focus:ring-1 focus:ring-rose"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-grafite mb-1">
                    Telefone / WhatsApp *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="(85) 99999-9999"
                    className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-grafite text-xs focus:ring-1 focus:ring-rose"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-grafite mb-1">
                    Aniversariante / Homenageado
                  </label>
                  <input
                    type="text"
                    value={birthdayPerson}
                    onChange={(e) => setBirthdayPerson(e.target.value)}
                    placeholder="Ex: Alice"
                    className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-grafite text-xs focus:ring-1 focus:ring-rose"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-grafite mb-1">Idade</label>
                  <input
                    type="number"
                    value={age}
                    onChange={(e) => setAge(e.target.value ? Number(e.target.value) : '')}
                    placeholder="Ex: 5"
                    className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-grafite text-xs focus:ring-1 focus:ring-rose"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-grafite mb-1">Tipo de Evento</label>
                  <select
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-grafite text-xs focus:ring-1 focus:ring-rose"
                  >
                    <option value="Aniversário">Aniversário</option>
                    <option value="Batizado">Batizado</option>
                    <option value="Chá Revelação">Chá Revelação</option>
                    <option value="Chá de Bebê">Chá de Bebê</option>
                    <option value="Casamento">Casamento</option>
                    <option value="Formatura">Formatura</option>
                    <option value="Corporativo">Corporativo</option>
                    <option value="Outro">Outro</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-grafite mb-1">Tema da Festa *</label>
                  <input
                    type="text"
                    required
                    value={theme}
                    onChange={(e) => setTheme(e.target.value)}
                    placeholder="Ex: Jardim Encantado, Safari, Princesas..."
                    className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-grafite text-xs focus:ring-1 focus:ring-rose"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-grafite mb-1">Paleta de Cores</label>
                  <input
                    type="text"
                    value={colors}
                    onChange={(e) => setColors(e.target.value)}
                    placeholder="Ex: Rosé, creme e verde oliva com dourado"
                    className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-grafite text-xs focus:ring-1 focus:ring-rose"
                  />
                </div>
              </div>

              {/* Datas e Horários */}
              <div className="p-4 bg-creme-light rounded-2xl border border-creme-dark space-y-3">
                <h4 className="text-xs font-bold text-grafite flex items-center space-x-1.5">
                  <Calendar className="w-4 h-4 text-rose" />
                  <span>Datas e Cronograma de Entrega / Retirada</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-grafite-muted mb-1">Data do Evento *</label>
                    <input
                      type="date"
                      required
                      value={eventDate}
                      onChange={(e) => {
                        setEventDate(e.target.value);
                        if (!pickupDate) setPickupDate(e.target.value);
                      }}
                      className="w-full px-3 py-1.5 rounded-lg border border-creme-dark bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-grafite-muted mb-1">Horário do Evento</label>
                    <input
                      type="time"
                      value={eventTime}
                      onChange={(e) => setEventTime(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-creme-dark bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-grafite-muted mb-1">Data de Retirada/Saída</label>
                    <input
                      type="date"
                      value={pickupDate}
                      onChange={(e) => setPickupDate(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-creme-dark bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-grafite-muted mb-1">Horário Previsto</label>
                    <input
                      type="time"
                      value={pickupTime}
                      onChange={(e) => setPickupTime(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-creme-dark bg-white text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Modalidade e Setores */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-grafite mb-1">Modalidade</label>
                  <select
                    value={modality}
                    onChange={(e) => setModality(e.target.value as any)}
                    className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-grafite text-xs"
                  >
                    <option value="retirada">Retirada no Atelier</option>
                    <option value="entrega">Entrega no Local</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-grafite mb-1">Setores Envolvidos</label>
                  <select
                    value={sectors}
                    onChange={(e) => setSectors(e.target.value as any)}
                    className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-grafite text-xs"
                  >
                    <option value="ambos">Ambos (Confeitaria & Papelaria)</option>
                    <option value="confeitaria">Apenas Confeitaria</option>
                    <option value="papelaria">Apenas Papelaria</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-grafite mb-1">Prioridade</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                    className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-grafite text-xs"
                  >
                    <option value="normal">Normal</option>
                    <option value="baixa">Baixa</option>
                    <option value="alta">Alta</option>
                    <option value="urgente">Urgente</option>
                  </select>
                </div>
              </div>

              {modality === 'entrega' && (
                <div>
                  <label className="block text-xs font-semibold text-grafite mb-1">Endereço Completo de Entrega</label>
                  <input
                    type="text"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Rua, número, bairro, cidade, ponto de referência"
                    className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-grafite text-xs"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-grafite mb-1">Observações Gerais</label>
                <textarea
                  rows={2}
                  value={generalNotes}
                  onChange={(e) => setGeneralNotes(e.target.value)}
                  placeholder="Restrições alimentares, cuidados especiais, instruções da cliente..."
                  className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-creme-light text-grafite text-xs"
                />
              </div>

              {/* Referências Fotográficas Gerais */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-grafite flex items-center space-x-1">
                    <ImageIcon className="w-4 h-4 text-rose" />
                    <span>Fotos Gerais do Evento & Decoração</span>
                  </label>
                  <label className="cursor-pointer text-xs font-bold text-rose hover:text-rose-dark flex items-center space-x-1">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingImage ? 'Enviando...' : 'Fazer Upload'}</span>
                    <input
                      type="file"
                      multiple
                      accept="image/*,.pdf"
                      onChange={handleImageUpload}
                      className="hidden"
                      disabled={uploadingImage}
                    />
                  </label>
                </div>

                {referenceImages.length === 0 ? (
                  <p className="text-xs text-grafite-muted italic">Nenhuma foto geral anexada ainda.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {referenceImages.map((url, idx) => (
                      <div key={idx} className="relative group w-20 h-20 rounded-xl overflow-hidden border border-creme-dark bg-creme shadow-sm">
                        <img src={url} alt="Referência" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setReferenceImages(referenceImages.filter((_, i) => i !== idx))}
                          className="absolute top-1 right-1 p-1 bg-grafite/80 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SECTION 2: BOLOS & FOTO DO MODELO */}
          {activeSection === 'bolos' && (
            <div className="space-y-6 animate-in fade-in">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-grafite">Módulo de Bolos Artísticos & Fotos de Modelo</h3>
                  <p className="text-xs text-grafite-muted">Cadastre os bolos e anexe a foto do modelo de referência para guiar a produção</p>
                </div>
                <button
                  type="button"
                  onClick={handleAddCake}
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-rose text-white text-xs font-semibold shadow-sm hover:bg-rose-dark"
                >
                  <Plus className="w-4 h-4" />
                  <span>Adicionar Bolo</span>
                </button>
              </div>

              {cakes.length === 0 ? (
                <div className="text-center py-10 bg-creme-light rounded-2xl border border-dashed border-creme-dark">
                  <CakeIcon className="w-10 h-10 mx-auto text-rose/50 mb-2" />
                  <p className="text-xs text-grafite">Nenhum bolo cadastrado nesta encomenda.</p>
                  <button
                    type="button"
                    onClick={handleAddCake}
                    className="mt-3 text-xs font-bold text-rose hover:underline"
                  >
                    + Adicionar o primeiro bolo
                  </button>
                </div>
              ) : (
                cakes.map((cake, cIndex) => (
                  <div key={cIndex} className="p-5 bg-creme-light rounded-2xl border border-creme-dark space-y-4">
                    <div className="flex items-center justify-between pb-2 border-b border-creme-dark">
                      <span className="font-bold text-xs text-rose flex items-center space-x-1.5">
                        <CakeIcon className="w-4 h-4" />
                        <span>Bolo #{cIndex + 1} — {cake.cake_type || 'Bolo'}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveCake(cIndex)}
                        className="text-xs text-rose-dark hover:text-rose font-medium flex items-center space-x-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remover</span>
                      </button>
                    </div>

                    {/* DESTAQUE: FOTO DO MODELO DO BOLO */}
                    <div className="p-4 bg-white rounded-2xl border-2 border-dashed border-rose/30 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h5 className="text-xs font-bold text-grafite flex items-center space-x-1.5">
                            <Camera className="w-4 h-4 text-rose" />
                            <span>Foto do Modelo de Referência do Bolo</span>
                          </h5>
                          <p className="text-[11px] text-grafite-muted">
                            Esta foto guiará a confeiteira e aparecerá na comanda de produção para a decoração.
                          </p>
                        </div>

                        <label className="cursor-pointer px-3 py-1.5 rounded-xl bg-rose-faint hover:bg-rose-faint/80 text-rose-dark text-xs font-bold flex items-center space-x-1.5 transition-all">
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            {uploadingCakeImageIdx === cIndex ? 'Enviando...' : 'Anexar Foto do Modelo'}
                          </span>
                          <input
                            type="file"
                            multiple
                            accept="image/*"
                            onChange={(e) => handleCakeModelPhotoUpload(cIndex, e)}
                            className="hidden"
                            disabled={uploadingCakeImageIdx === cIndex}
                          />
                        </label>
                      </div>

                      {/* Galeria de Fotos do Modelo deste Bolo */}
                      {(!cake.reference_images || cake.reference_images.length === 0) ? (
                        <div className="p-4 bg-creme-light/50 rounded-xl text-center text-xs text-grafite-muted italic">
                          Nenhuma foto de modelo anexada para este bolo. Clique em "Anexar Foto do Modelo".
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-3 pt-1">
                          {cake.reference_images.map((imgUrl, imgIdx) => (
                            <div
                              key={imgIdx}
                              className="relative group w-24 h-24 rounded-2xl overflow-hidden border-2 border-rose-light/50 bg-creme shadow-soft"
                            >
                              <img src={imgUrl} alt="Modelo do Bolo" className="w-full h-full object-cover" />
                              {imgIdx === 0 && (
                                <span className="absolute bottom-1 left-1 right-1 bg-rose/90 text-white text-[9px] font-bold py-0.5 text-center rounded">
                                  Modelo
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => handleRemoveCakeModelPhoto(cIndex, imgIdx)}
                                className="absolute top-1 right-1 p-1 bg-grafite/80 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                title="Remover foto do modelo"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-grafite mb-1">Tipo de Bolo</label>
                        <input
                          type="text"
                          value={cake.cake_type || ''}
                          onChange={(e) => handleUpdateCake(cIndex, 'cake_type', e.target.value)}
                          placeholder="Ex: Chantininho Espatulado"
                          className="w-full px-3 py-1.5 rounded-lg border border-creme-dark bg-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-grafite mb-1">Peso (kg)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={cake.weight_kg || 1}
                          onChange={(e) => handleUpdateCake(cIndex, 'weight_kg', Number(e.target.value))}
                          className="w-full px-3 py-1.5 rounded-lg border border-creme-dark bg-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-grafite mb-1">Andares</label>
                        <input
                          type="number"
                          value={cake.tier_count || 1}
                          onChange={(e) => handleUpdateCake(cIndex, 'tier_count', Number(e.target.value))}
                          className="w-full px-3 py-1.5 rounded-lg border border-creme-dark bg-white text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-grafite mb-1">Massa</label>
                        <input
                          type="text"
                          value={cake.batter || ''}
                          onChange={(e) => handleUpdateCake(cIndex, 'batter', e.target.value)}
                          placeholder="Baunilha, Chocolate, Red Velvet..."
                          className="w-full px-3 py-1.5 rounded-lg border border-creme-dark bg-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-grafite mb-1">Recheios</label>
                        <input
                          type="text"
                          value={cake.fillings || ''}
                          onChange={(e) => handleUpdateCake(cIndex, 'fillings', e.target.value)}
                          placeholder="Brigadeiro, Ninho, Doce de leite..."
                          className="w-full px-3 py-1.5 rounded-lg border border-creme-dark bg-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-grafite mb-1">Cobertura</label>
                        <input
                          type="text"
                          value={cake.frosting || ''}
                          onChange={(e) => handleUpdateCake(cIndex, 'frosting', e.target.value)}
                          placeholder="Chantininho, Ganache..."
                          className="w-full px-3 py-1.5 rounded-lg border border-creme-dark bg-white text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-grafite mb-1">Nome e Idade no Bolo</label>
                        <input
                          type="text"
                          value={cake.name_and_age || ''}
                          onChange={(e) => handleUpdateCake(cIndex, 'name_and_age', e.target.value)}
                          placeholder="Ex: Alice 5 anos"
                          className="w-full px-3 py-1.5 rounded-lg border border-creme-dark bg-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-grafite mb-1">Valor do Bolo (R$)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={cake.unit_price || 0}
                          onChange={(e) => handleUpdateCake(cIndex, 'unit_price', Number(e.target.value))}
                          className="w-full px-3 py-1.5 rounded-lg border border-creme-dark bg-white text-xs"
                        />
                      </div>
                    </div>

                    {/* SOLICITAÇÃO DE PAPELARIA / TOPO DE BOLO (DIRECIONAMENTO PARA LÍVIA OU OUTRO) */}
                    <div className="p-4 bg-lavanda-faint/30 rounded-2xl border-2 border-lavanda/30 space-y-3">
                      <div className="flex items-center justify-between pb-2 border-b border-lavanda/20">
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={cake.cake_topper || false}
                            onChange={(e) => handleUpdateCake(cIndex, 'cake_topper', e.target.checked)}
                            className="rounded text-lavanda focus:ring-lavanda"
                          />
                          <span className="text-xs font-bold text-grafite flex items-center space-x-1.5">
                            <Scissors className="w-4 h-4 text-lavanda-dark" />
                            <span>Solicitar Papelaria / Topo de Bolo Personalizado</span>
                          </span>
                        </label>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-lavanda text-white">
                          Papelaria
                        </span>
                      </div>

                      {cake.cake_topper && (
                        <div className="space-y-3 pt-1 animate-in fade-in">
                          {/* Seleção do Responsável: Lívia ou Outro */}
                          <div>
                            <label className="block text-[11px] font-bold text-grafite mb-1 flex items-center space-x-1">
                              <User className="w-3.5 h-3.5 text-lavanda-dark" />
                              <span>Responsável pela Papelaria:</span>
                            </label>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleUpdateCake(cIndex, 'paperwork_responsible', 'Lívia')}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 ${
                                  (cake.paperwork_responsible || 'Lívia') === 'Lívia'
                                    ? 'bg-lavanda text-white shadow-sm'
                                    : 'bg-white text-grafite border border-creme-dark hover:border-lavanda'
                                }`}
                              >
                                <span>🌸 Lívia (Papelaria)</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (cake.paperwork_responsible === 'Lívia') {
                                    handleUpdateCake(cIndex, 'paperwork_responsible', '');
                                  }
                                }}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 ${
                                  cake.paperwork_responsible && cake.paperwork_responsible !== 'Lívia'
                                    ? 'bg-lavanda text-white shadow-sm'
                                    : 'bg-white text-grafite border border-creme-dark hover:border-lavanda'
                                }`}
                              >
                                <span>Outro membro...</span>
                              </button>
                            </div>
                            {cake.paperwork_responsible !== 'Lívia' && (
                              <input
                                type="text"
                                value={cake.paperwork_responsible || ''}
                                onChange={(e) => handleUpdateCake(cIndex, 'paperwork_responsible', e.target.value)}
                                placeholder="Digite o nome do(a) responsável pela papelaria..."
                                className="mt-2 w-full px-3 py-1.5 rounded-xl border border-lavanda/40 bg-white text-xs font-medium"
                              />
                            )}
                          </div>

                          {/* O que a Lívia precisa fazer */}
                          <div>
                            <label className="block text-[11px] font-bold text-grafite mb-1 flex items-center space-x-1">
                              <FileText className="w-3.5 h-3.5 text-lavanda-dark" />
                              <span>
                                O que a {cake.paperwork_responsible || 'Lívia'} precisa fazer (Instruções detalhadas):
                              </span>
                            </label>
                            <textarea
                              rows={3}
                              value={cake.paperwork_instructions || cake.topper_notes || ''}
                              onChange={(e) => {
                                handleUpdateCake(cIndex, 'paperwork_instructions', e.target.value);
                                handleUpdateCake(cIndex, 'topper_notes', e.target.value);
                              }}
                              placeholder="Ex: Topo em 3 camadas com nome e idade em lamicote dourado, borboletas em 3D nos tons rosé e lavanda para encaixar no topo e na lateral do bolo. Dimensões máx: 18cm..."
                              className="w-full px-3 py-2 rounded-xl border border-lavanda/30 bg-white text-xs text-grafite placeholder:text-grafite-muted focus:ring-1 focus:ring-lavanda"
                            />
                          </div>

                          {/* Horário de Entrega e Vínculo com Modelo do Bolo */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            <div>
                              <label className="block text-[11px] font-semibold text-grafite mb-1 flex items-center space-x-1">
                                <Clock className="w-3 h-3 text-verde" />
                                <span>Horário de Entrega na Bancada:</span>
                              </label>
                              <input
                                type="time"
                                value={cake.delivery_to_kitchen_time || '12:00'}
                                onChange={(e) => handleUpdateCake(cIndex, 'delivery_to_kitchen_time', e.target.value)}
                                className="w-full px-3 py-1.5 rounded-xl border border-creme-dark bg-white text-xs font-bold text-grafite"
                              />
                            </div>

                            <div className="p-2.5 bg-white/90 rounded-xl border border-lavanda/20 flex items-center space-x-2 text-[11px]">
                              <Camera className="w-4 h-4 text-rose shrink-0" />
                              <div>
                                <span className="font-bold text-grafite block">Modelo do Bolo Vinculado</span>
                                <p className="text-grafite-muted text-[10px]">
                                  {cake.reference_images && cake.reference_images.length > 0
                                    ? 'Foto do modelo anexada acima será enviada para o painel da Lívia.'
                                    : 'Anexe a foto do modelo acima para a Lívia visualizar enquanto cria o topo.'}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Checklist etapas */}
                    <div className="pt-2">
                      <span className="block text-[11px] font-bold text-grafite-muted uppercase mb-2">
                        Etapas de Produção do Bolo (Checklist):
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {cake.checklist?.map((step, sIdx) => (
                          <button
                            key={step.id || sIdx}
                            type="button"
                            onClick={() => {
                              const updatedChecklist = [...(cake.checklist || [])];
                              updatedChecklist[sIdx].done = !updatedChecklist[sIdx].done;
                              handleUpdateCake(cIndex, 'checklist', updatedChecklist);
                            }}
                            className={`flex items-center space-x-2 p-2 rounded-lg border text-left text-[11px] transition-all ${
                              step.done
                                ? 'bg-verde-faint text-verde-dark border-verde/40'
                                : 'bg-white text-grafite border-creme-dark hover:bg-creme'
                            }`}
                          >
                            {step.done ? (
                              <CheckSquare className="w-3.5 h-3.5 text-verde shrink-0" />
                            ) : (
                              <Square className="w-3.5 h-3.5 text-grafite-muted shrink-0" />
                            )}
                            <span className={step.done ? 'line-through opacity-80' : ''}>{step.title}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* SECTION 3: ITENS & KITS (DOCES PERSONALIZADOS) */}
          {activeSection === 'itens' && (
            <div className="space-y-6 animate-in fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-grafite flex items-center space-x-1.5">
                    <Sparkles className="w-4 h-4 text-rose" />
                    <span>Lançamento Rápido de Doces Tradicionais & Personalizados</span>
                  </h3>
                  <p className="text-xs text-grafite-muted">
                    Defina diretamente a quantidade de cada doce desejado. O sistema calcula os totais automaticamente.
                  </p>
                </div>

                <div className="self-start sm:self-auto px-3 py-1 rounded-xl bg-rose-faint text-rose-dark text-xs font-bold border border-rose-light/40">
                  {totalSweetsCount} doces selecionados
                </div>
              </div>

              {/* GRADE RÁPIDA DOS 13 DOCES ESPECIFICADOS */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {STANDARD_SWEETS_PRESET.map((sweet) => {
                  const qty = getPresetQuantity(sweet.name);
                  const price = getPresetPrice(sweet.name, sweet.defaultPrice);
                  const subtotal = qty * price;
                  const isSelected = qty > 0;

                  return (
                    <div
                      key={sweet.id}
                      className={`p-3.5 rounded-2xl border transition-all flex flex-col justify-between ${
                        isSelected
                          ? 'bg-rose-faint/30 border-rose shadow-soft ring-1 ring-rose/20'
                          : 'bg-white border-creme-dark hover:border-creme-dark/80 hover:bg-creme-light/40'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-1 mb-1">
                          <h4 className="font-bold text-xs text-grafite line-clamp-1">{sweet.name}</h4>
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full shrink-0 ${
                              isSelected ? 'bg-rose text-white' : 'bg-creme text-grafite-muted'
                            }`}
                          >
                            {qty} un
                          </span>
                        </div>

                        {/* Preço Unitário */}
                        <div className="flex items-center space-x-1 text-[11px] text-grafite-muted mb-3">
                          <span>R$/un:</span>
                          <input
                            type="number"
                            step="0.10"
                            min="0"
                            value={price}
                            onChange={(e) => handlePresetPriceChange(sweet, Number(e.target.value))}
                            className="w-16 px-1.5 py-0.5 rounded border border-creme-dark bg-white text-right text-xs font-semibold text-grafite"
                          />
                        </div>
                      </div>

                      {/* Controles de Quantidade */}
                      <div className="pt-2 border-t border-creme-dark/60 flex items-center justify-between gap-1">
                        <div className="flex items-center space-x-1">
                          <button
                            type="button"
                            onClick={() => handlePresetQuantityChange(sweet, Math.max(0, qty - 5))}
                            className="px-1.5 py-1 rounded bg-creme hover:bg-creme-dark text-[10px] font-bold text-grafite-muted hover:text-grafite"
                            title="Remover 5"
                          >
                            -5
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePresetQuantityChange(sweet, Math.max(0, qty - 1))}
                            className="p-1 rounded bg-creme hover:bg-creme-dark text-grafite-muted hover:text-grafite"
                            title="Remover 1"
                          >
                            <Minus className="w-3 h-3" />
                          </button>

                          {/* Campo de Quantidade Direta */}
                          <input
                            type="number"
                            min="0"
                            value={qty === 0 ? '' : qty}
                            placeholder="0"
                            onChange={(e) =>
                              handlePresetQuantityChange(
                                sweet,
                                e.target.value === '' ? 0 : Number(e.target.value)
                              )
                            }
                            className={`w-14 px-1.5 py-1 rounded-lg border text-center text-xs font-bold ${
                              isSelected
                                ? 'border-rose bg-white text-rose-dark'
                                : 'border-creme-dark bg-creme-light text-grafite'
                            }`}
                          />

                          <button
                            type="button"
                            onClick={() => handlePresetQuantityChange(sweet, qty + 1)}
                            className="p-1 rounded bg-creme hover:bg-creme-dark text-grafite-muted hover:text-grafite"
                            title="Adicionar 1"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePresetQuantityChange(sweet, qty + 5)}
                            className="px-1.5 py-1 rounded bg-creme hover:bg-creme-dark text-[10px] font-bold text-grafite-muted hover:text-grafite"
                            title="Adicionar 5"
                          >
                            +5
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePresetQuantityChange(sweet, qty + 10)}
                            className="px-1.5 py-1 rounded bg-rose-faint hover:bg-rose-faint/80 text-[10px] font-bold text-rose-dark"
                            title="Adicionar 10"
                          >
                            +10
                          </button>
                        </div>

                        {/* Subtotal do Doce */}
                        <span className="text-xs font-bold text-grafite shrink-0">
                          {isSelected ? `R$ ${subtotal.toFixed(2)}` : 'R$ 0,00'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* OPÇÕES ADICIONAIS: KITS PROMOCIONAIS E OUTROS ITENS */}
              <div className="p-4 bg-creme-light rounded-2xl border border-creme-dark space-y-3">
                <span className="text-xs font-bold text-grafite block">
                  Kits Promocionais ou Outros Itens do Catálogo:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-grafite-muted mb-1">Adicionar Kit de Festa:</label>
                    <select
                      onChange={(e) => {
                        if (e.target.value) {
                          handleAddKit(e.target.value);
                          e.target.value = '';
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-creme-dark bg-white text-xs"
                      defaultValue=""
                    >
                      <option value="" disabled>Selecione um Kit para carregar composição...</option>
                      {kitsList.map((k) => (
                        <option key={k.id} value={k.id}>
                          {k.name} — R$ {k.price.toFixed(2)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-grafite-muted mb-1">Outro Doce ou Item Avulso:</label>
                    <select
                      onChange={(e) => {
                        if (e.target.value) {
                          handleAddProduct(e.target.value);
                          e.target.value = '';
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-creme-dark bg-white text-xs"
                      defaultValue=""
                    >
                      <option value="" disabled>Selecione um item adicional do catálogo...</option>
                      {productsList.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.category}) — R$ {p.price.toFixed(2)}/un
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* TABELA DE ITENS SELECIONADOS */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold text-grafite uppercase tracking-wider">
                    Resumo dos Doces & Itens na Encomenda ({items.length} tipos de itens)
                  </h4>
                  <span className="text-xs font-bold text-rose">
                    Total: R$ {itemsTotal.toFixed(2)}
                  </span>
                </div>

                {items.length === 0 ? (
                  <div className="text-center py-8 bg-white rounded-2xl border border-dashed border-creme-dark text-xs text-grafite-muted">
                    Nenhum doce selecionado ainda. Ajuste as quantidades na grade acima.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {items.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-white rounded-xl border border-creme-dark flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-soft"
                      >
                        <div className="flex-1">
                          <input
                            type="text"
                            value={item.item_name || ''}
                            onChange={(e) => handleUpdateItem(idx, 'item_name', e.target.value)}
                            className="font-bold text-xs text-grafite bg-transparent border-b border-transparent hover:border-creme-dark focus:border-rose w-full"
                          />
                          <span className="text-[10px] text-grafite-muted">{item.category || 'Doce'}</span>
                        </div>

                        <div className="flex items-center space-x-3 w-full sm:w-auto justify-between sm:justify-end">
                          <div className="flex items-center space-x-1.5">
                            <label className="text-[11px] text-grafite-muted">Qtd:</label>
                            <input
                              type="number"
                              min="1"
                              value={item.quantity || 1}
                              onChange={(e) => handleUpdateItem(idx, 'quantity', Number(e.target.value))}
                              className="w-16 px-2 py-1 rounded-lg border border-creme-dark text-xs text-center font-bold"
                            />
                          </div>

                          <div className="flex items-center space-x-1.5">
                            <label className="text-[11px] text-grafite-muted">R$/un:</label>
                            <input
                              type="number"
                              step="0.01"
                              value={item.unit_price || 0}
                              onChange={(e) => handleUpdateItem(idx, 'unit_price', Number(e.target.value))}
                              className="w-20 px-2 py-1 rounded-lg border border-creme-dark text-xs text-right font-bold"
                            />
                          </div>

                          <span className="text-xs font-bold text-grafite min-w-[70px] text-right">
                            R$ {(Number(item.quantity || 1) * Number(item.unit_price || 0)).toFixed(2)}
                          </span>

                          <button
                            type="button"
                            onClick={() => handleRemoveItem(idx)}
                            className="p-1.5 text-grafite-muted hover:text-rose-dark rounded-lg hover:bg-rose-faint"
                            title="Remover doce"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SECTION 4: FINANCEIRO */}
          {activeSection === 'financeiro' && (
            <div className="space-y-4 animate-in fade-in max-w-lg mx-auto">
              <h3 className="text-sm font-bold text-grafite">Resumo de Valores da Encomenda</h3>

              <div className="p-4 bg-creme-light rounded-2xl border border-creme-dark space-y-3">
                <div className="flex justify-between text-xs text-grafite">
                  <span>Subtotal Bolos:</span>
                  <span className="font-semibold">R$ {cakesTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs text-grafite">
                  <span>Subtotal Doces & Kits ({totalSweetsCount} un):</span>
                  <span className="font-semibold">R$ {itemsTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs font-bold text-grafite pt-2 border-t border-creme-dark">
                  <span>Total dos Produtos:</span>
                  <span>R$ {totalAmount.toFixed(2)}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-grafite mb-1">Desconto (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={discountAmount}
                    onChange={(e) => setDiscountAmount(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-white text-xs font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-grafite mb-1">Taxa de Entrega (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={deliveryFee}
                    onChange={(e) => setDeliveryFee(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl border border-creme-dark bg-white text-xs font-bold"
                  />
                </div>
              </div>

              <div className="p-4 bg-rose-faint rounded-2xl border border-rose/30 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-rose-dark uppercase tracking-wider block">
                    Valor Final do Pedido
                  </span>
                  <span className="text-[10px] text-grafite-muted">Moeda: Real Brasileiro (BRL)</span>
                </div>
                <span className="font-serif text-2xl font-bold text-rose-dark">
                  R$ {netTotal.toFixed(2)}
                </span>
              </div>
            </div>
          )}

          {/* Action Footer */}
          <div className="pt-4 border-t border-creme-dark flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-grafite-muted hover:text-grafite"
            >
              Cancelar
            </button>

            <div className="flex items-center space-x-3">
              {savingStatus === 'saved' && (
                <span className="text-xs font-bold text-verde flex items-center space-x-1">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Salvo com sucesso! Abrindo comanda...</span>
                </span>
              )}

              <button
                type="submit"
                disabled={savingStatus === 'saving'}
                className="flex items-center space-x-2 px-6 py-2.5 rounded-xl bg-rose hover:bg-rose-dark text-white text-xs font-semibold shadow-card transition-all disabled:opacity-70"
              >
                <Save className="w-4 h-4" />
                <span>{savingStatus === 'saving' ? 'Salvando...' : 'Salvar Encomenda'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
