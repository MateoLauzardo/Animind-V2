from flask import Flask, jsonify, request
from app.errors import ClipServiceError





#NOTE - service is a 'clipservice' object from service.py
def create_app(service):
    
    # instance 
    app = Flask(__name__)
    

    # Not a route/a decorator. "error" is an OBJECT. Whatever error that is raised from errors.py 
    @app.errorhandler(ClipServiceError)
    def handle_error(error):
        # return "error": str(self) , status code 
        return jsonify(error.to_dict()), error.status_code
    
    
    
    @app.route("/shows", methods=["POST"])
    def create_show_route():
        
        # reads the json body from a request
        # {"slug": "naruto", "title": "Naruto"} -> could just do two strings but we are requesting json so needs to be in that format PLUS its fragile 
        # we use json cuz its POST and post sends data in json format 
        data = request.get_json(silent=True) or {}
        
        # call service.create.show 
        # needs a slug and title from data 
        new_show_created = service.create_show(data.get("slug"), data.get("title"))
        
        return jsonify(new_show_created), 201
    
    
    
    
    @app.route("/shows", methods=["GET"])
    def list_shows_route():

        # .args reading from url 
        limit = request.args.get("limit", default=10, type=int)
        offset = request.args.get("offset", default=0, type=int)

        return jsonify(service.list_shows(limit, offset))
        
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    return app 