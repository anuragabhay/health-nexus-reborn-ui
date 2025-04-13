
-- This migration adds functions to manage pharmacy inventory requests

-- Function to get all pharmacy inventory requests
CREATE OR REPLACE FUNCTION get_pharmacy_inventory_requests()
RETURNS TABLE (
    id uuid,
    item_id uuid,
    item_name text,
    quantity_requested integer,
    status text,
    notes text,
    request_date timestamptz,
    approved_date timestamptz,
    fulfilled_date timestamptz
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        i.id,
        i.id as item_id,
        i.item_name,
        COALESCE(
            (regexp_matches(i.notes, 'Requested: (\d+)'))[1]::integer,
            0
        ) as quantity_requested,
        i.status,
        i.notes,
        i.updated_at as request_date,
        NULL::timestamptz as approved_date,
        NULL::timestamptz as fulfilled_date
    FROM 
        inventory_items i
    WHERE 
        i.category = 'Medication' 
        AND i.status = 'requested';
END;
$$ LANGUAGE plpgsql;

-- Function to create an inventory request
CREATE OR REPLACE FUNCTION create_inventory_request(
    p_item_id uuid,
    p_quantity integer,
    p_notes text
)
RETURNS boolean AS $$
BEGIN
    UPDATE inventory_items
    SET 
        notes = 'Requested: ' || p_quantity || ' units. Notes: ' || COALESCE(p_notes, 'None'),
        status = 'requested',
        updated_at = now()
    WHERE id = p_item_id;
    
    RETURN FOUND;
END;
$$ LANGUAGE plpgsql;
