
-- Create function to get pharmacy inventory requests with item names
CREATE OR REPLACE FUNCTION public.get_pharmacy_inventory_requests()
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
) 
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    r.id, 
    r.item_id, 
    i.item_name, 
    r.quantity_requested, 
    r.status, 
    r.notes, 
    r.request_date, 
    r.approved_date, 
    r.fulfilled_date
  FROM 
    pharmacy_inventory_requests r
  JOIN 
    inventory_items i ON r.item_id = i.id
  ORDER BY 
    r.request_date DESC;
$$;

-- Create function to create a new inventory request
CREATE OR REPLACE FUNCTION public.create_inventory_request(
  p_item_id uuid,
  p_quantity integer,
  p_notes text DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO pharmacy_inventory_requests (
    item_id, 
    quantity_requested, 
    notes, 
    status,
    request_date
  ) VALUES (
    p_item_id, 
    p_quantity, 
    p_notes, 
    'pending',
    now()
  );
  
  RETURN TRUE;
EXCEPTION
  WHEN OTHERS THEN
    RETURN FALSE;
END;
$$;
