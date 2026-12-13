
#! Exception is base class for errors, Meaning when we run into an error we will have if statements will say "Raise X(Y)"




#SECTION - Exception is base class for errors / built in class in python. 
# Classes that inherit from it can be raised and caught with try/except.
class InventoryError(Exception):
    status_code = 400

    
    # turns the error into a dict, so Flask can send it back as JSON
    def to_dict(self):
        pass




#SECTION - this class is mean for duplicate error (SKU that already exists)
class DuplicateSKUError(InventoryError):
    status_code = 409

    def __init__(self, sku):
        
        #* private variable
        self.__sku = sku 
        
        # pass the message to Exception, which stores it in args / built in class in python. Its meant to saves the error message
        # stores the message inside the error object (in args).
        super().__init__(f"sku already exists: {sku}")

    # method anyone can call that allows u to see the private attibute sku 
    @property
    def sku(self):
        return self.__sku





class ProductNotFoundError(InventoryError):
    def __init__(self, product_id):
        
        #* private variable
        self.__product_id = product_id 
        
        super().__init__(f"product_id not found: {product_id}")
        
    @property
    def product_id(self):
        return self.__product_id





class InsufficientStockError(InventoryError):
    def __init__(self, product_id, stock, delta):
        pass

    @property
    def product_id(self):
        pass

    @property
    def stock(self):
        pass

    @property
    def delta(self):
        pass