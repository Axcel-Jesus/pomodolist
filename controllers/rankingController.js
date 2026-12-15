const db = require('../db');

const periodos = {
    dia: {
        etiqueta: 'Hoy',
        inicio: "(CURRENT_TIMESTAMP AT TIME ZONE 'America/Lima')::date",
        fin: "((CURRENT_TIMESTAMP AT TIME ZONE 'America/Lima')::date + 1)"
    },
    semana: {
        etiqueta: 'Esta semana',
        inicio: "DATE_TRUNC('week', CURRENT_TIMESTAMP AT TIME ZONE 'America/Lima')::date",
        fin: "(DATE_TRUNC('week', CURRENT_TIMESTAMP AT TIME ZONE 'America/Lima')::date + 7)"
    },
    mes: {
        etiqueta: 'Este mes',
        inicio: "DATE_TRUNC('month', CURRENT_TIMESTAMP AT TIME ZONE 'America/Lima')::date",
        fin: "(DATE_TRUNC('month', CURRENT_TIMESTAMP AT TIME ZONE 'America/Lima')::date + INTERVAL '1 month')::date"
    },
    anio: {
        etiqueta: 'Este año',
        inicio: "DATE_TRUNC('year', CURRENT_TIMESTAMP AT TIME ZONE 'America/Lima')::date",
        fin: "(DATE_TRUNC('year', CURRENT_TIMESTAMP AT TIME ZONE 'America/Lima')::date + INTERVAL '1 year')::date"
    }
};

exports.getRanking = async (req, res) => {
    const periodoSolicitado = req.query.periodo || 'dia';
    const periodo = periodos[periodoSolicitado];
    if (!periodo) {
        return res.status(400).json({ error: 'El periodo debe ser dia, semana, mes o anio' });
    }

    try {
        const result = await db.query(`
            WITH puntuaciones AS (
                SELECT u.id AS usuario_id,
                       u.alias,
                       SUM(sp.duracion_minutos)::INTEGER AS minutos,
                       ROW_NUMBER() OVER (
                           ORDER BY SUM(sp.duracion_minutos) DESC, LOWER(u.alias), u.id
                       )::INTEGER AS posicion
                FROM usuarios u
                JOIN sesiones_pomodoro sp ON sp.usuario_id = u.id
                WHERE sp.tipo = 'trabajo'
                  AND sp.completado_en >= (
                      ${periodo.inicio}::timestamp AT TIME ZONE 'America/Lima'
                  ) AT TIME ZONE current_setting('TimeZone')
                  AND sp.completado_en < (
                      ${periodo.fin}::timestamp AT TIME ZONE 'America/Lima'
                  ) AT TIME ZONE current_setting('TimeZone')
                GROUP BY u.id, u.alias
            )
            SELECT usuario_id, alias, minutos, posicion
            FROM puntuaciones
            WHERE posicion <= 3 OR usuario_id = $1
            ORDER BY posicion
        `, [req.session.userId || null]);

        const top = result.rows
            .filter((row) => row.posicion <= 3)
            .map(({ alias, minutos, posicion }) => ({ alias, minutos, posicion }));
        const currentUser = result.rows.find((row) => row.usuario_id === req.session.userId);

        res.status(200).json({
            periodo: periodoSolicitado,
            etiqueta: periodo.etiqueta,
            sesionActiva: Boolean(req.session.userId),
            top,
            posicionUsuario: currentUser
                ? { posicion: currentUser.posicion, minutos: currentUser.minutos }
                : null
        });
    } catch (error) {
        console.error('Error al obtener el ranking:', error);
        res.status(500).json({ error: 'No se pudo cargar el ranking' });
    }
};
