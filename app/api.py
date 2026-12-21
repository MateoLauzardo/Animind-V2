from flask import Flask, Response, jsonify, request
from app.errors import ClipServiceError, InvalidFileError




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
        
    

    @app.route('/shows/<slug>/clips', methods=["GET"])
    def list_clips_route(slug:str):
        
        limit = request.args.get("limit", default=10, type=int)
        offset = request.args.get("offset", default=0, type=int)

        return jsonify(service.list_clips(slug, limit, offset))
    
    
    
    @app.route("/clips/<int:clip_id>/download", methods=["GET"])
    def download_clip_route(clip_id:int):

        clip, data = service.download_clip(clip_id)

        headers = {"Content-Disposition": f'attachment; filename="clip-{clip["id"]}.mp4"'}
        return Response(data, mimetype="video/mp4", headers=headers)



    @app.route("/clips/<int:clip_id>", methods=["DELETE"])
    def delete_clip_route(clip_id:int):

        return jsonify(service.delete_clip(clip_id))
    
    
    @app.route("/shows/<slug>/clips", methods=["POST"])
    def upload_clip_route(slug:str):
        
        
        # comes from request 
        title_given = request.form.get("title")
        file_given = request.files.get("file")
        
        
        if file_given is None:
            raise InvalidFileError("no file included")
        
        file_name_given = file_given.filename
        file_bytes_given = file_given.read()
        

        new_clip_created = service.upload_clip(slug, title_given, file_name_given, file_bytes_given)
        
        
        return jsonify(new_clip_created), 201
    
   
    
    
    return app 