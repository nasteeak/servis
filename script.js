let orders = JSON.parse(localStorage.getItem('orders')) || [];
let employees = JSON.parse(localStorage.getItem('employees')) || [
    { id: 1, name: 'Иванов Иван Иванович', position: 'Старший мастер' },
    { id: 2, name: 'Петров Петр Петрович', position: 'Мастер' },
    { id: 3, name: 'Сидоров Сидор Сидорович', position: 'Мастер' }
];

let services = [
    'Замена масла', 'Замена фильтров', 'Диагностика двигателя', 'Ремонт тормозной системы',
    'Замена колодок', 'Развал-схождение', 'Замена свечей', 'Ремонт подвески',
    'Замена ремня ГРМ', 'Компьютерная диагностика', 'Замена аккумулятора', 'Шиномонтаж',
    'Балансировка колес', 'Ремонт выхлопной системы', 'Замена жидкости ГУР',
    'Промывка инжектора', 'Ремонт кондиционера', 'Другое'
];

document.addEventListener('DOMContentLoaded', function() {
    renderOrders();
    updateStats();
    updateEmployeeSelects();
    renderEmployees();
    
    const today = new Date();
    const monthAgo = new Date(today.getTime() - (30 * 24 * 60 * 60 * 1000));
    document.getElementById('reportDateTo').valueAsDate = today;
    document.getElementById('reportDateFrom').valueAsDate = monthAgo;
    
    document.getElementById('searchInput').addEventListener('input', renderOrders);
    document.getElementById('statusFilter').addEventListener('change', renderOrders);
    document.getElementById('employeeFilter').addEventListener('change', renderOrders);
    document.getElementById('orderForm').addEventListener('submit', handleOrderSubmit);
});

function openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
    if (modalId === 'orderModal') {
        updateServiceSelects();
    }
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
    if (modalId === 'orderModal') {
        document.getElementById('orderForm').reset();
        document.getElementById('servicesContainer').innerHTML = `
            <div class="service-row">
                <select name="service[]" class="service-select">
                    <option value="">Выберите услугу</option>
                </select>
                <input type="number" name="price[]" placeholder="Цена" class="service-price">
                <button type="button" class="btn-remove" onclick="removeServiceRow(this)">✕</button>
            </div>
        `;
    }
}

function handleOrderSubmit(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const orderServices = [];
    const prices = [];
    
    formData.getAll('service[]').forEach((service, index) => {
        if (service) {
            orderServices.push(service);
            prices.push(parseFloat(formData.getAll('price[]')[index]) || 0);
        }
    });
    
    if (orderServices.length === 0) {
        alert('Добавьте хотя бы одну услугу');
        return;
    }
    
    const order = {
        id: Date.now(),
        brand: formData.get('brand'),
        model: formData.get('model'),
        color: formData.get('color'),
        number: formData.get('number'),
        owner: formData.get('owner'),
        phone: formData.get('phone'),
        employeeId: parseInt(formData.get('employee')),
        services: orderServices,
        prices: prices,
        status: 'active',
        createdAt: new Date().toISOString()
    };
    
    orders.unshift(order);
    saveOrders();
    renderOrders();
    updateStats();
    closeModal('orderModal');
    showNotification('Заявка успешно создана!');
}

function renderOrders() {
    const search = document.getElementById('searchInput').value.toLowerCase();
    const statusFilter = document.getElementById('statusFilter').value;
    const employeeFilter = document.getElementById('employeeFilter').value;
    
    let filteredOrders = orders.filter(order => {
        const matchesSearch = order.number.toLowerCase().includes(search) || order.owner.toLowerCase().includes(search);
        const matchesStatus = statusFilter === 'all' || (statusFilter === 'completed' && order.status === 'completed') || (statusFilter === 'active' && order.status === 'active');
        const matchesEmployee = employeeFilter === 'all' || order.employeeId === parseInt(employeeFilter);
        return matchesSearch && matchesStatus && matchesEmployee;
    });
    
    const container = document.getElementById('ordersList');
    
    if (filteredOrders.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📭</div>
                <h3>Заявок не найдено</h3>
                <p>Создайте новую заявку или измените параметры фильтра</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = filteredOrders.map(order => {
        const employee = employees.find(e => e.id === order.employeeId);
        const totalPrice = order.prices.reduce((a, b) => a + b, 0);
        
        return `
            <div class="order-card ${order.status} ${order.status === 'active' ? 'urgent' : ''}" onclick="showOrderDetails(${order.id})">
                <div class="order-header">
                    <div class="order-id">#${order.id.toString().slice(-4)}</div>
                    <div class="order-status ${order.status === 'completed' ? 'status-completed' : 'status-pending'}">
                        ${order.status === 'completed' ? '✓ Выполнено' : '⏳ В работе'}
                    </div>
                </div>
                <div class="order-main-info">
                    <div class="info-item">
                        <span class="info-label">Авто</span>
                        <span class="info-value">${order.brand} ${order.model}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Номер</span>
                        <span class="info-value">${order.number}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Владелец</span>
                        <span class="info-value">${order.owner}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Мастер</span>
                        <span class="info-value">${employee ? employee.name : 'Не назначен'}</span>
                    </div>
                </div>
                <div class="order-services">
                    ${order.services.map((service, i) => `
                        <div class="service-item">
                            <span>${service}</span>
                            <span>${order.prices[i]} ₽</span>
                        </div>
                    `).join('')}
                </div>
                <div class="total-price">Итого: ${totalPrice} ₽</div>
                <div class="order-actions" onclick="event.stopPropagation()">
                    ${order.status === 'active' ? `
                        <button class="btn btn-success btn-small" onclick="completeOrder(${order.id})">✓ Выполнить</button>
                    ` : `
                        <button class="btn btn-secondary btn-small" onclick="reopenOrder(${order.id})">↺ Вернуть</button>
                    `}
                    <button class="btn btn-primary btn-small" onclick="showOrderDetails(${order.id})">Подробнее</button>
                    <button class="btn btn-danger btn-small" onclick="deleteOrder(${order.id})">🗑</button>
                </div>
            </div>
        `;
    }).join('');
}

function showOrderDetails(orderId) {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;
    
    const employee = employees.find(e => e.id === order.employeeId);
    const totalPrice = order.prices.reduce((a, b) => a + b, 0);
    const date = new Date(order.createdAt).toLocaleString('ru-RU');
    
    document.getElementById('detailOrderId').textContent = order.id.toString().slice(-4);
    document.getElementById('orderDetailsContent').innerHTML = `
        <div class="detail-section">
            <h3>Автомобиль</h3>
            <div class="detail-grid">
                <div class="detail-item"><strong>Марка</strong><span>${order.brand}</span></div>
                <div class="detail-item"><strong>Модель</strong><span>${order.model}</span></div>
                <div class="detail-item"><strong>Цвет</strong><span>${order.color || 'Не указан'}</span></div>
                <div class="detail-item"><strong>Гос. номер</strong><span>${order.number}</span></div>
            </div>
        </div>
        <div class="detail-section">
            <h3>Владелец</h3>
            <div class="detail-grid">
                <div class="detail-item"><strong>ФИО</strong><span>${order.owner}</span></div>
                <div class="detail-item"><strong>Телефон</strong><span>${order.phone || 'Не указан'}</span></div>
            </div>
        </div>
        <div class="detail-section">
            <h3>Мастер</h3>
            <div class="detail-item" style="display: inline-block;">
                <strong>Сотрудник</strong>
                <span>${employee ? employee.name + ' (' + employee.position + ')' : 'Не назначен'}</span>
            </div>
        </div>
        <div class="detail-section">
            <h3>Услуги</h3>
            <div class="order-services">
                ${order.services.map((service, i) => `
                    <div class="service-item">
                        <span>${service}</span>
                        <span><strong>${order.prices[i]} ₽</strong></span>
                    </div>
                `).join('')}
                <div class="total-price">Итого: ${totalPrice} ₽</div>
            </div>
        </div>
        <div class="detail-section">
            <h3>Информация</h3>
            <div class="detail-grid">
                <div class="detail-item"><strong>Дата создания</strong><span>${date}</span></div>
                <div class="detail-item">
                    <strong>Статус</strong>
                    <span style="color: ${order.status === 'completed' ? 'var(--success)' : 'var(--accent)'}">
                        ${order.status === 'completed' ? '✓ Выполнено' : '⏳ В работе'}
                    </span>
                </div>
            </div>
        </div>
        <div class="modal-footer" style="border-top: none; padding-top: 0;">
            <button class="btn" onclick="closeModal('orderDetailsModal')">Закрыть</button>
            ${order.status === 'active' ? `
                <button class="btn btn-success" onclick="completeOrder(${order.id}); closeModal('orderDetailsModal')">✓ Выполнить</button>
            ` : `
                <button class="btn btn-secondary" onclick="reopenOrder(${order.id}); closeModal('orderDetailsModal')">↺ Вернуть в работу</button>
            `}
        </div>
    `;
    openModal('orderDetailsModal');
}

function completeOrder(orderId) {
    const order = orders.find(o => o.id === orderId);
    if (order) {
        order.status = 'completed';
        order.completedAt = new Date().toISOString();
        saveOrders();
        renderOrders();
        updateStats();
        showNotification('Заявка выполнена!');
    }
}

function reopenOrder(orderId) {
    const order = orders.find(o => o.id === orderId);
    if (order) {
        order.status = 'active';
        delete order.completedAt;
        saveOrders();
        renderOrders();
        updateStats();
        showNotification('Заявка возвращена в работу');
    }
}

function deleteOrder(orderId) {
    if (confirm('Вы уверены, что хотите удалить эту заявку?')) {
        orders = orders.filter(o => o.id !== orderId);
        saveOrders();
        renderOrders();
        updateStats();
        showNotification('Заявка удалена');
    }
}

function renderEmployees() {
    const container = document.getElementById('employeesList');
    container.innerHTML = employees.map(emp => `
        <div class="employee-item">
            <div class="employee-info">
                <h4>${emp.name}</h4>
                <p>${emp.position}</p>
            </div>
            <div class="employee-actions">
                <button class="btn btn-danger btn-small" onclick="deleteEmployee(${emp.id})">🗑 Удалить</button>
            </div>
        </div>
    `).join('');
}

function addEmployee() {
    const name = document.getElementById('newEmployeeName').value.trim();
    const position = document.getElementById('newEmployeePosition').value.trim();
    
    if (!name) {
        alert('Введите имя сотрудника');
        return;
    }
    
    employees.push({ id: Date.now(), name: name, position: position || 'Мастер' });
    localStorage.setItem('employees', JSON.stringify(employees));
    document.getElementById('newEmployeeName').value = '';
    document.getElementById('newEmployeePosition').value = '';
    renderEmployees();
    updateEmployeeSelects();
    showNotification('Сотрудник добавлен');
}

function deleteEmployee(id) {
    if (confirm('Удалить сотрудника?')) {
        employees = employees.filter(e => e.id !== id);
        localStorage.setItem('employees', JSON.stringify(employees));
        renderEmployees();
        updateEmployeeSelects();
        showNotification('Сотрудник удален');
    }
}

function updateEmployeeSelects() {
    const selects = [document.getElementById('employeeSelect'), document.getElementById('employeeFilter')];
    selects.forEach(select => {
        if (!select) return;
        const currentValue = select.value;
        const isFilter = select.id === 'employeeFilter';
        select.innerHTML = isFilter ? '<option value="all">Все мастера</option>' : '<option value="">Выберите мастера</option>';
        employees.forEach(emp => {
            const option = document.createElement('option');
            option.value = emp.id;
            option.textContent = emp.name;
            select.appendChild(option);
        });
        select.value = currentValue;
    });
}

function updateServiceSelects() {
    document.querySelectorAll('.service-select').forEach(select => {
        const currentValue = select.value;
        select.innerHTML = '<option value="">Выберите услугу</option>';
        services.forEach(service => {
            const option = document.createElement('option');
            option.value = service;
            option.textContent = service;
            select.appendChild(option);
        });
        select.value = currentValue;
    });
}

function addServiceRow() {
    const container = document.getElementById('servicesContainer');
    const row = document.createElement('div');
    row.className = 'service-row';
    row.innerHTML = `
        <select name="service[]" class="service-select">
            <option value="">Выберите услугу</option>
            ${services.map(s => `<option value="${s}">${s}</option>`).join('')}
        </select>
        <input type="number" name="price[]" placeholder="Цена" class="service-price">
        <button type="button" class="btn-remove" onclick="removeServiceRow(this)">✕</button>
    `;
    container.appendChild(row);
}

function removeServiceRow(btn) {
    const rows = document.querySelectorAll('.service-row');
    if (rows.length > 1) {
        btn.parentElement.remove();
    } else {
        alert('Должна быть хотя бы одна услуга');
    }
}

function updateStats() {
    const total = orders.length;
    const completed = orders.filter(o => o.status === 'completed').length;
    const active = total - completed;
    const revenue = orders.filter(o => o.status === 'completed').reduce((sum, o) => sum + o.prices.reduce((a, b) => a + b, 0), 0);
    
    document.getElementById('totalOrders').textContent = total;
    document.getElementById('activeOrders').textContent = active;
    document.getElementById('completedOrders').textContent = completed;
    document.getElementById('totalRevenue').textContent = revenue.toLocaleString('ru-RU') + ' ₽';
}

function generateReport() {
    const dateFrom = new Date(document.getElementById('reportDateFrom').value);
    const dateTo = new Date(document.getElementById('reportDateTo').value);
    dateTo.setHours(23, 59, 59, 999);
    
    const filteredOrders = orders.filter(order => {
        if (order.status !== 'completed') return false;
        const orderDate = new Date(order.completedAt || order.createdAt);
        return orderDate >= dateFrom && orderDate <= dateTo;
    });
    
    const completed = filteredOrders.length;
    const revenue = filteredOrders.reduce((sum, o) => sum + o.prices.reduce((a, b) => a + b, 0), 0);
    const average = completed > 0 ? Math.round(revenue / completed) : 0;
    
    document.getElementById('reportCompleted').textContent = completed;
    document.getElementById('reportRevenue').textContent = revenue.toLocaleString('ru-RU') + ' ₽';
    document.getElementById('reportAverage').textContent = average.toLocaleString('ru-RU') + ' ₽';
    
    const servicesStats = {};
    filteredOrders.forEach(order => {
        order.services.forEach((service, i) => {
            if (!servicesStats[service]) servicesStats[service] = { count: 0, total: 0 };
            servicesStats[service].count++;
            servicesStats[service].total += order.prices[i];
        });
    });
    
    document.getElementById('reportServicesTable').innerHTML = Object.entries(servicesStats)
        .sort((a, b) => b[1].count - a[1].count)
        .map(([service, data]) => `
            <tr>
                <td>${service}</td>
                <td>${data.count}</td>
                <td>${data.total.toLocaleString('ru-RU')} ₽</td>
            </tr>
        `).join('');
    
    const employeeStats = {};
    filteredOrders.forEach(order => {
        const emp = employees.find(e => e.id === order.employeeId);
        const empName = emp ? emp.name : 'Не назначен';
        if (!employeeStats[empName]) employeeStats[empName] = { count: 0, revenue: 0 };
        employeeStats[empName].count++;
        employeeStats[empName].revenue += order.prices.reduce((a, b) => a + b, 0);
    });
    
    document.getElementById('reportEmployeesTable').innerHTML = Object.entries(employeeStats)
        .sort((a, b) => b[1].revenue - a[1].revenue)
        .map(([name, data]) => `
            <tr>
                <td>${name}</td>
                <td>${data.count}</td>
                <td>${data.revenue.toLocaleString('ru-RU')} ₽</td>
            </tr>
        `).join('');
}

function saveOrders() {
    localStorage.setItem('orders', JSON.stringify(orders));
}

function showNotification(message) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed; bottom: 20px; right: 20px; background: var(--primary); color: white;
        padding: 0.8rem 1.5rem; border-radius: 6px; box-shadow: 0 5px 20px rgba(0,0,0,0.2);
        z-index: 2000; animation: slideIn 0.3s ease; font-weight: 600; font-size: 0.9rem;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', function(e) {
        if (e.target === this) this.classList.remove('active');
    });
});

const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn { from { transform: translateX(400px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
    @keyframes slideOut { from { transform: translateX(0); opacity: 1; } to { transform: translateX(400px); opacity: 0; } }
`;
document.head.appendChild(style);