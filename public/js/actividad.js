window.renderActivityChart = (container, days) => {
    if (!container) return;

    const values = days.map((day) => Number(day.minutos) || 0);
    const maxMinutes = Math.max(...values, 1);
    const chart = document.createElement('div');
    chart.className = 'activity-chart';
    chart.setAttribute('role', 'img');
    chart.setAttribute('aria-label', 'Minutos de enfoque por día durante los últimos siete días');

    days.forEach((day, index) => {
        const column = document.createElement('div');
        column.className = 'activity-chart-day';

        const track = document.createElement('div');
        track.className = 'activity-chart-track';

        const bar = document.createElement('span');
        bar.className = 'activity-chart-bar';
        bar.style.height = `${Math.max(3, (values[index] / maxMinutes) * 100)}%`;
        const minutos = values[index];
        const unidad = minutos === 1 ? 'minuto' : 'minutos';
        bar.title = `${day.dia}: ${minutos} ${unidad} de enfoque`;
        bar.setAttribute('aria-label', `${minutos} ${unidad} de enfoque el ${day.dia}`);
        track.append(bar);

        const label = document.createElement('span');
        label.className = 'activity-chart-label';
        label.textContent = day.dia;

        column.append(track, label);
        chart.append(column);
    });

    const totalMinutes = values.reduce((total, minutes) => total + minutes, 0);
    container.replaceChildren(chart);
    if (totalMinutes === 0) {
        const emptyMessage = document.createElement('p');
        emptyMessage.className = 'activity-chart-empty';
        emptyMessage.textContent = 'Aún no hay sesiones esta semana. Inicia un bloque de enfoque y aquí verás tu progreso.';
        container.append(emptyMessage);
    }
};
