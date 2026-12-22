import db from '../db';

export async function moveToTrash(entityType: string, entityId: string, entityData: any, deletedBy: string | null) {
  try {
    await db.query(
      `INSERT INTO admin_trash (entity_type, entity_id, entity_data, deleted_by) VALUES (?, ?, ?, ?)`,
      [entityType, entityId, JSON.stringify(entityData), deletedBy]
    );
  } catch (e) {
    console.error(`Failed to move ${entityType} ${entityId} to trash:`, e);
    throw e;
  }
}

export async function restoreFromTrash(trashId: number) {
  if (trashId <= -100000) {
    const vId = Math.abs(trashId) - 100000;
    const [vRows] = await db.query("SELECT contact_email FROM vendors WHERE id = ?", [vId]) as any;
    
    await db.query("UPDATE vendors SET deleted_at = NULL, deleted_by = NULL, is_active = 1 WHERE id = ?", [vId]);
    
    if (vRows.length && vRows[0].contact_email) {
      await db.query("UPDATE vendor_registrations SET status = 'approved' WHERE contact_email = ?", [vRows[0].contact_email]);
    }
    return;
  }
  if (trashId < 0) {
    const regId = Math.abs(trashId);
    await db.query("UPDATE vendor_registrations SET status = 'pending' WHERE id = ?", [regId]);
    return;
  }

  const [rows] = await db.query(`SELECT * FROM admin_trash WHERE id = ?`, [trashId]);
  const record = (rows as any[])[0];
  if (!record) throw new Error("Trash record not found");

  const data = typeof record.entity_data === 'string' ? JSON.parse(record.entity_data) : record.entity_data;
  const { entity_type } = record;

  if (entity_type === 'user' && data.user) {
    const insertObj = async (tableName: string, obj: any) => {
      const keys = Object.keys(obj);
      const values = Object.values(obj).map(val => {
        if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(val)) {
          return val.replace('T', ' ').replace('Z', '').split('.')[0];
        }
        return val;
      });
      const placeholders = keys.map(() => '?').join(', ');
      const columns = keys.map(k => `\`${k}\``).join(', ');
      await db.query(`INSERT INTO \`${tableName}\` (${columns}) VALUES (${placeholders})`, values);
    };
    
    await insertObj('users', data.user);
    if (data.profile) await insertObj('profiles', data.profile);
    await db.query(`DELETE FROM admin_trash WHERE id = ?`, [trashId]);
    return;
  }

  // Build dynamic INSERT query based on the original data keys
  const keys = Object.keys(data);
  const values = Object.values(data).map(val => {
    if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(val)) {
      return val.replace('T', ' ').replace('Z', '').split('.')[0];
    }
    return val;
  });
  const placeholders = keys.map(() => '?').join(', ');

  let tableName = '';
  switch (entity_type) {
    case 'user': tableName = 'users'; break;
    case 'vendor': tableName = 'vendors'; break;
    case 'occasion': tableName = 'occasions'; break;
    case 'job': tableName = 'jobs'; break;
    case 'blog': tableName = 'blog_posts'; break;
    case 'wish_item': tableName = 'wish_items'; break;
    case 'cheer': tableName = 'cheers'; break;
    case 'wishlist': tableName = 'wishlists'; break;
    case 'testimonial':
      // Testimonials are special, we just update the wishlist row
      await db.query(`UPDATE wishlists SET testimonial_text = ?, testimonial_rating = ?, testimonial_published = ?, testimonial_private = ? WHERE id = ?`, 
        [data.testimonial_text, data.testimonial_rating, data.testimonial_published, data.testimonial_private, data.id]);
      await db.query(`DELETE FROM admin_trash WHERE id = ?`, [trashId]);
      return;
    default:
      throw new Error(`Unsupported entity type for restore: ${entity_type}`);
  }

  // Use REPLACE INTO or INSERT IGNORE in case it already exists? INSERT is fine since ID is included
  try {
    const columns = keys.map(k => `\`${k}\``).join(', ');
    await db.query(`INSERT INTO \`${tableName}\` (${columns}) VALUES (${placeholders})`, values);
    
    // If it's a user, we must also restore their profile if we stored it?
    // For now we assume we only stored the user row. We should probably just do users for now.
    
    // Finally remove from trash
    await db.query(`DELETE FROM admin_trash WHERE id = ?`, [trashId]);
  } catch (e) {
    console.error(`Failed to restore ${entity_type} from trash:`, e);
    throw e;
  }
}

export async function getHistory(search?: string, type?: string, dateRange?: string, deletedBy?: string, page: number = 1, limit: number = 10) {
  // 1. Auto-remove history older than 30 days
  await db.query(`DELETE FROM admin_trash WHERE deleted_at < NOW() - INTERVAL 30 DAY`);
  
  // 2. We can also optionally delete rejected registrations older than 30 days if desired
  await db.query(`DELETE FROM vendor_registrations WHERE status = 'rejected' AND created_at < NOW() - INTERVAL 30 DAY`);

  // 3. Auto-remove soft-deleted vendors older than 30 days
  await db.query(`DELETE FROM vendors WHERE deleted_at < NOW() - INTERVAL 30 DAY`);

  // 4. Fetch admin trash
  const [trashRows] = await db.query(`SELECT * FROM admin_trash ORDER BY deleted_at DESC`) as any;

  // 5. Fetch rejected vendor registrations
  const [rejectedRegs] = await db.query(`
    SELECT id, business_name, contact_email as email, created_at 
    FROM vendor_registrations 
    WHERE status = 'rejected'
  `) as any;

  const rejectedRecords = (rejectedRegs as any[]).map(reg => ({
    id: -reg.id, // Use negative ID to avoid collision with admin_trash IDs
    entity_type: 'registration',
    entity_id: reg.id.toString(),
    entity_data: { business_name: reg.business_name, contact_email: reg.email, notes: 'Rejected Registration' },
    deleted_by: 'Moderator / System',
    deleted_at: reg.created_at
  }));

  // 6. Fetch soft-deleted vendors
  const [deletedVendors] = await db.query(`
    SELECT id, business_name, contact_email as email, deleted_by, deleted_at
    FROM vendors
    WHERE deleted_at IS NOT NULL
  `) as any;

  const softDeletedVendorRecords = deletedVendors.map((v: any) => ({
    id: -100000 - v.id,
    entity_type: 'vendor',
    entity_id: v.id.toString(),
    entity_data: { business_name: v.business_name, email: v.email, note: 'Soft-Deleted Vendor Profile' },
    deleted_by: v.deleted_by || 'Unknown',
    deleted_at: v.deleted_at
  }));

  // Combine and sort
  let combined = [...trashRows, ...rejectedRecords, ...softDeletedVendorRecords];
  combined.sort((a, b) => new Date(b.deleted_at).getTime() - new Date(a.deleted_at).getTime());
  
  if (type && type !== "all") {
    combined = combined.filter(x => x.entity_type === type);
  }

  if (dateRange && dateRange !== "all") {
    const now = new Date();
    combined = combined.filter(x => {
      const d = new Date(x.deleted_at);
      if (dateRange === "today") return d.toDateString() === now.toDateString();
      if (dateRange === "week") return now.getTime() - d.getTime() <= 7 * 24 * 60 * 60 * 1000;
      if (dateRange === "month") return now.getTime() - d.getTime() <= 30 * 24 * 60 * 60 * 1000;
      return true;
    });
  }

  if (deletedBy && deletedBy !== "all") {
    combined = combined.filter(x => x.deleted_by === deletedBy);
  }

  if (search) {
    const q = search.toLowerCase();
    combined = combined.filter(x => 
      (x.entity_type && x.entity_type.toLowerCase().includes(q)) ||
      (x.deleted_by && x.deleted_by.toLowerCase().includes(q)) ||
      (x.entity_data && JSON.stringify(x.entity_data).toLowerCase().includes(q))
    );
  }

  // Get unique deleters BEFORE returning
  const allDeleters = Array.from(new Set([...trashRows, ...rejectedRecords, ...softDeletedVendorRecords].map(x => x.deleted_by).filter(Boolean))).sort();

  const total = combined.length;
  const totalPages = Math.ceil(total / limit) || 1;
  const paginatedRecords = combined.slice((page - 1) * limit, page * limit);

  return {
    records: paginatedRecords,
    total,
    page,
    limit,
    totalPages,
    deleters: allDeleters
  };
}

export async function deletePermanently(trashId: number) {
  if (trashId <= -100000) {
    const vId = Math.abs(trashId) - 100000;
    await db.query(`DELETE FROM vendors WHERE id = ?`, [vId]);
    return;
  }
  if (trashId < 0) {
    const regId = Math.abs(trashId);
    await db.query(`DELETE FROM vendor_registrations WHERE id = ?`, [regId]);
    return;
  }
  await db.query(`DELETE FROM admin_trash WHERE id = ?`, [trashId]);
}
